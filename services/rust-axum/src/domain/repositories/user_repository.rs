use async_trait::async_trait;
use chrono::{DateTime, NaiveDate, Utc};
use uuid::Uuid;

use crate::domain::entities::user::{Gender, MaritalStatus, Role, User};

#[derive(Debug, Clone)]
pub struct CreateUserData {
    pub name: String,
    pub cpf: String,
    pub birth_date: NaiveDate,
    pub gender: Gender,
    pub marital_status: MaritalStatus,
    pub email: String,
    pub phone: Option<String>,
    pub password_hash: String,
    pub role: Role,
}

#[derive(Debug, Clone, Default)]
pub struct UpdateUserData {
    pub name: Option<String>,
    pub birth_date: Option<NaiveDate>,
    pub gender: Option<Gender>,
    pub marital_status: Option<MaritalStatus>,
    pub email: Option<String>,
    pub phone: Option<Option<String>>,
}

#[derive(Debug, Clone)]
pub struct PaginationParams {
    pub page: i64,
    pub limit: i64,
}

#[derive(Debug, Clone)]
pub struct PaginatedResult<T> {
    pub data: Vec<T>,
    pub pagination: PaginationMeta,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PaginationMeta {
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
}

#[derive(Debug, Clone)]
pub struct RefreshTokenRecord {
    pub user_id: Uuid,
    pub expires_at: DateTime<Utc>,
}

#[async_trait]
pub trait UserRepository: Send + Sync {
    async fn create(&self, data: CreateUserData) -> Result<User, sqlx::Error>;
    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, sqlx::Error>;
    async fn find_by_email(&self, email: &str) -> Result<Option<User>, sqlx::Error>;
    async fn find_by_cpf(&self, cpf: &str) -> Result<Option<User>, sqlx::Error>;
    async fn find_all(&self, params: PaginationParams) -> Result<PaginatedResult<User>, sqlx::Error>;
    async fn update(&self, id: Uuid, data: UpdateUserData) -> Result<User, sqlx::Error>;
    async fn delete(&self, id: Uuid) -> Result<(), sqlx::Error>;
    async fn increment_failed_logins(&self, id: Uuid) -> Result<User, sqlx::Error>;
    async fn reset_failed_logins(&self, id: Uuid) -> Result<(), sqlx::Error>;
    async fn lock_account(&self, id: Uuid, until: DateTime<Utc>) -> Result<(), sqlx::Error>;
}

#[async_trait]
pub trait RefreshTokenRepository: Send + Sync {
    async fn create(&self, user_id: Uuid, token: &str, expires_at: DateTime<Utc>) -> Result<(), sqlx::Error>;
    async fn find_by_token(&self, token: &str) -> Result<Option<RefreshTokenRecord>, sqlx::Error>;
    async fn delete_by_token(&self, token: &str) -> Result<(), sqlx::Error>;
    async fn delete_by_user_id(&self, user_id: Uuid) -> Result<(), sqlx::Error>;
}

#[async_trait]
pub trait PasswordHasher: Send + Sync {
    async fn hash(&self, password: &str) -> Result<String, bcrypt::BcryptError>;
    async fn compare(&self, password: &str, hash: &str) -> Result<bool, bcrypt::BcryptError>;
}

#[derive(Debug, Clone)]
pub struct TokenPayload {
    pub sub: Uuid,
    pub email: String,
    pub role: Role,
}

pub trait TokenService: Send + Sync {
    fn generate_access_token(&self, payload: &TokenPayload) -> Result<String, jsonwebtoken::errors::Error>;
    fn generate_refresh_token(&self) -> String;
    fn verify_access_token(&self, token: &str) -> Result<TokenPayload, jsonwebtoken::errors::Error>;
}
