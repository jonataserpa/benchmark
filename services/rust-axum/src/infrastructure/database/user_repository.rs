use async_trait::async_trait;
use chrono::{DateTime, NaiveDate, NaiveDateTime, Utc};
use sqlx::{FromRow, PgPool};
use uuid::Uuid;

use crate::domain::entities::user::{Gender, MaritalStatus, Role, User};
use crate::domain::repositories::{
    CreateUserData, PaginatedResult, PaginationMeta, PaginationParams, RefreshTokenRecord,
    RefreshTokenRepository, UpdateUserData, UserRepository,
};

#[derive(FromRow)]
struct UserRow {
    id: Uuid,
    name: String,
    cpf: String,
    #[sqlx(rename = "birthDate")]
    birth_date: NaiveDate,
    gender: Gender,
    #[sqlx(rename = "maritalStatus")]
    marital_status: MaritalStatus,
    email: String,
    phone: Option<String>,
    password_hash: String,
    role: Role,
    failed_logins: i32,
    locked_until: Option<NaiveDateTime>,
    created_at: NaiveDateTime,
    updated_at: NaiveDateTime,
}

impl From<UserRow> for User {
    fn from(row: UserRow) -> Self {
        User {
            id: row.id,
            name: row.name,
            cpf: row.cpf,
            birth_date: row.birth_date,
            gender: row.gender,
            marital_status: row.marital_status,
            email: row.email,
            phone: row.phone,
            password_hash: row.password_hash,
            role: row.role,
            failed_logins: row.failed_logins,
            locked_until: row.locked_until.map(|dt| dt.and_utc()),
            created_at: row.created_at.and_utc(),
            updated_at: row.updated_at.and_utc(),
        }
    }
}

pub struct SqlxUserRepository {
    pool: PgPool,
}

impl SqlxUserRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl UserRepository for SqlxUserRepository {
    async fn create(&self, data: CreateUserData) -> Result<User, sqlx::Error> {
        let id = Uuid::new_v4();
        let now = Utc::now();
        let row = sqlx::query_as::<_, UserRow>(
            r#"
            INSERT INTO users (
                id, name, cpf, "birthDate", gender, "maritalStatus",
                email, phone, password_hash, role, failed_logins,
                locked_until, created_at, updated_at
            )
            VALUES ($1, $2, $3, $4, $5::"Gender", $6::"MaritalStatus", $7, $8, $9, $10::"Role", 0, NULL, $11, $11)
            RETURNING
                id, name, cpf, "birthDate", gender, "maritalStatus",
                email, phone, password_hash, role, failed_logins,
                locked_until, created_at, updated_at
            "#,
        )
        .bind(id)
        .bind(&data.name)
        .bind(&data.cpf)
        .bind(data.birth_date)
        .bind(data.gender.db_value())
        .bind(data.marital_status.db_value())
        .bind(data.email.to_lowercase())
        .bind(&data.phone)
        .bind(&data.password_hash)
        .bind(data.role.db_value())
        .bind(now.naive_utc())
        .fetch_one(&self.pool)
        .await?;

        Ok(row.into())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, sqlx::Error> {
        let row = sqlx::query_as::<_, UserRow>(
            r#"
            SELECT id, name, cpf, "birthDate", gender, "maritalStatus",
                   email, phone, password_hash, role, failed_logins,
                   locked_until, created_at, updated_at
            FROM users WHERE id = $1
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(Into::into))
    }

    async fn find_by_email(&self, email: &str) -> Result<Option<User>, sqlx::Error> {
        let row = sqlx::query_as::<_, UserRow>(
            r#"
            SELECT id, name, cpf, "birthDate", gender, "maritalStatus",
                   email, phone, password_hash, role, failed_logins,
                   locked_until, created_at, updated_at
            FROM users WHERE email = $1
            "#,
        )
        .bind(email.to_lowercase())
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(Into::into))
    }

    async fn find_by_cpf(&self, cpf: &str) -> Result<Option<User>, sqlx::Error> {
        let row = sqlx::query_as::<_, UserRow>(
            r#"
            SELECT id, name, cpf, "birthDate", gender, "maritalStatus",
                   email, phone, password_hash, role, failed_logins,
                   locked_until, created_at, updated_at
            FROM users WHERE cpf = $1
            "#,
        )
        .bind(cpf)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(Into::into))
    }

    async fn find_all(&self, params: PaginationParams) -> Result<PaginatedResult<User>, sqlx::Error> {
        let offset = (params.page - 1) * params.limit;

        let total: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM users")
            .fetch_one(&self.pool)
            .await?;

        let rows = sqlx::query_as::<_, UserRow>(
            r#"
            SELECT id, name, cpf, "birthDate", gender, "maritalStatus",
                   email, phone, password_hash, role, failed_logins,
                   locked_until, created_at, updated_at
            FROM users
            ORDER BY created_at DESC
            LIMIT $1 OFFSET $2
            "#,
        )
        .bind(params.limit)
        .bind(offset)
        .fetch_all(&self.pool)
        .await?;

        let total_pages = if params.limit > 0 {
            (total + params.limit - 1) / params.limit
        } else {
            0
        };

        Ok(PaginatedResult {
            data: rows.into_iter().map(Into::into).collect(),
            pagination: PaginationMeta {
                page: params.page,
                limit: params.limit,
                total,
                total_pages,
            },
        })
    }

    async fn update(&self, id: Uuid, data: UpdateUserData) -> Result<User, sqlx::Error> {
        let row = sqlx::query_as::<_, UserRow>(
            r#"
            UPDATE users SET
                name = COALESCE($2, name),
                "birthDate" = COALESCE($3, "birthDate"),
                gender = COALESCE($4::"Gender", gender),
                "maritalStatus" = COALESCE($5::"MaritalStatus", "maritalStatus"),
                email = COALESCE($6, email),
                phone = CASE WHEN $7 THEN $8 ELSE phone END,
                updated_at = NOW()
            WHERE id = $1
            RETURNING
                id, name, cpf, "birthDate", gender, "maritalStatus",
                email, phone, password_hash, role, failed_logins,
                locked_until, created_at, updated_at
            "#,
        )
        .bind(id)
        .bind(data.name)
        .bind(data.birth_date)
        .bind(data.gender.map(|g| g.db_value()))
        .bind(data.marital_status.map(|s| s.db_value()))
        .bind(data.email.map(|e| e.to_lowercase()))
        .bind(data.phone.is_some())
        .bind(data.phone.flatten())
        .fetch_one(&self.pool)
        .await?;

        Ok(row.into())
    }

    async fn delete(&self, id: Uuid) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM users WHERE id = $1")
            .bind(id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    async fn increment_failed_logins(&self, id: Uuid) -> Result<User, sqlx::Error> {
        let row = sqlx::query_as::<_, UserRow>(
            r#"
            UPDATE users SET failed_logins = failed_logins + 1, updated_at = NOW()
            WHERE id = $1
            RETURNING
                id, name, cpf, "birthDate", gender, "maritalStatus",
                email, phone, password_hash, role, failed_logins,
                locked_until, created_at, updated_at
            "#,
        )
        .bind(id)
        .fetch_one(&self.pool)
        .await?;

        Ok(row.into())
    }

    async fn reset_failed_logins(&self, id: Uuid) -> Result<(), sqlx::Error> {
        sqlx::query(
            "UPDATE users SET failed_logins = 0, locked_until = NULL, updated_at = NOW() WHERE id = $1",
        )
        .bind(id)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    async fn lock_account(&self, id: Uuid, until: DateTime<Utc>) -> Result<(), sqlx::Error> {
        sqlx::query("UPDATE users SET locked_until = $2, updated_at = NOW() WHERE id = $1")
            .bind(id)
            .bind(until.naive_utc())
            .execute(&self.pool)
            .await?;
        Ok(())
    }
}

pub struct SqlxRefreshTokenRepository {
    pool: PgPool,
}

impl SqlxRefreshTokenRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl RefreshTokenRepository for SqlxRefreshTokenRepository {
    async fn create(
        &self,
        user_id: Uuid,
        token: &str,
        expires_at: DateTime<Utc>,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            "INSERT INTO refresh_tokens (id, token, user_id, expires_at) VALUES ($1, $2, $3, $4)",
        )
        .bind(Uuid::new_v4())
        .bind(token)
        .bind(user_id)
        .bind(expires_at.naive_utc())
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_by_token(&self, token: &str) -> Result<Option<RefreshTokenRecord>, sqlx::Error> {
        let record = sqlx::query_as::<_, (Uuid, NaiveDateTime)>(
            "SELECT user_id, expires_at FROM refresh_tokens WHERE token = $1",
        )
        .bind(token)
        .fetch_optional(&self.pool)
        .await?;

        Ok(record.map(|(user_id, expires_at)| RefreshTokenRecord {
            user_id,
            expires_at: expires_at.and_utc(),
        }))
    }

    async fn delete_by_token(&self, token: &str) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM refresh_tokens WHERE token = $1")
            .bind(token)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    async fn delete_by_user_id(&self, user_id: Uuid) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM refresh_tokens WHERE user_id = $1")
            .bind(user_id)
            .execute(&self.pool)
            .await?;
        Ok(())
    }
}
