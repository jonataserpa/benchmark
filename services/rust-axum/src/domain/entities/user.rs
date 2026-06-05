use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "Gender", rename_all = "SCREAMING_SNAKE_CASE")]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Gender {
    Male,
    Female,
    Other,
    NotInformed,
}

impl Gender {
    pub const fn db_value(self) -> &'static str {
        match self {
            Self::Male => "MALE",
            Self::Female => "FEMALE",
            Self::Other => "OTHER",
            Self::NotInformed => "NOT_INFORMED",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "MaritalStatus", rename_all = "SCREAMING_SNAKE_CASE")]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum MaritalStatus {
    Single,
    Married,
    Divorced,
    Widowed,
    Other,
}

impl MaritalStatus {
    pub const fn db_value(self) -> &'static str {
        match self {
            Self::Single => "SINGLE",
            Self::Married => "MARRIED",
            Self::Divorced => "DIVORCED",
            Self::Widowed => "WIDOWED",
            Self::Other => "OTHER",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "Role", rename_all = "SCREAMING_SNAKE_CASE")]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Role {
    Admin,
    Operator,
    User,
}

impl Role {
    pub const fn db_value(self) -> &'static str {
        match self {
            Self::Admin => "ADMIN",
            Self::Operator => "OPERATOR",
            Self::User => "USER",
        }
    }
}

#[derive(Debug, Clone)]
pub struct User {
    pub id: uuid::Uuid,
    pub name: String,
    pub cpf: String,
    pub birth_date: chrono::NaiveDate,
    pub gender: Gender,
    pub marital_status: MaritalStatus,
    pub email: String,
    pub phone: Option<String>,
    pub password_hash: String,
    pub role: Role,
    pub failed_logins: i32,
    pub locked_until: Option<chrono::DateTime<chrono::Utc>>,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub updated_at: chrono::DateTime<chrono::Utc>,
}

impl User {
    pub fn create(
        name: String,
        cpf: String,
        birth_date: chrono::NaiveDate,
        gender: Gender,
        marital_status: MaritalStatus,
        email: String,
        phone: Option<String>,
        password_hash: String,
        role: Role,
    ) -> Self {
        let now = chrono::Utc::now();
        Self {
            id: uuid::Uuid::new_v4(),
            name: name.trim().to_string(),
            cpf,
            birth_date,
            gender,
            marital_status,
            email: email.to_lowercase(),
            phone,
            password_hash,
            role,
            failed_logins: 0,
            locked_until: None,
            created_at: now,
            updated_at: now,
        }
    }

    pub fn is_locked(&self) -> bool {
        self.locked_until
            .map(|until| until > chrono::Utc::now())
            .unwrap_or(false)
    }

    pub fn can_be_accessed_by(&self, requester_id: uuid::Uuid, requester_role: Role) -> bool {
        if requester_role == Role::Admin || requester_role == Role::Operator {
            return true;
        }
        requester_id == self.id
    }

    pub fn can_be_modified_by(&self, requester_id: uuid::Uuid, requester_role: Role) -> bool {
        if requester_role == Role::Admin {
            return true;
        }
        requester_id == self.id
    }

    pub fn to_response(&self) -> UserResponse {
        UserResponse {
            id: self.id,
            name: self.name.clone(),
            cpf: self.cpf.clone(),
            birth_date: self.birth_date.format("%Y-%m-%d").to_string(),
            gender: self.gender,
            marital_status: self.marital_status,
            email: self.email.clone(),
            phone: self.phone.clone(),
            role: self.role,
            created_at: self.created_at.to_rfc3339(),
            updated_at: self.updated_at.to_rfc3339(),
        }
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UserResponse {
    pub id: uuid::Uuid,
    pub name: String,
    pub cpf: String,
    pub birth_date: String,
    pub gender: Gender,
    pub marital_status: MaritalStatus,
    pub email: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub phone: Option<String>,
    pub role: Role,
    pub created_at: String,
    pub updated_at: String,
}

#[cfg(test)]
mod tests {
    use super::*;

    fn base_props() -> (String, String, chrono::NaiveDate, Gender, MaritalStatus, String, Option<String>, String, Role) {
        (
            "João Silva".to_string(),
            "52998224725".to_string(),
            chrono::NaiveDate::from_ymd_opt(1990, 5, 15).unwrap(),
            Gender::Male,
            MaritalStatus::Single,
            "joao@example.com".to_string(),
            None,
            "hash".to_string(),
            Role::User,
        )
    }

    #[test]
    fn should_create_user_with_defaults() {
        let (name, cpf, birth_date, gender, marital_status, email, phone, password_hash, role) =
            base_props();
        let user = User::create(
            name,
            cpf,
            birth_date,
            gender,
            marital_status,
            email.clone(),
            phone,
            password_hash,
            role,
        );
        assert!(!user.id.is_nil());
        assert_eq!(user.name, "João Silva");
        assert_eq!(user.email, email);
        assert_eq!(user.failed_logins, 0);
    }

    #[test]
    fn should_allow_admin_to_access_any_user() {
        let (name, cpf, birth_date, gender, marital_status, email, phone, password_hash, role) =
            base_props();
        let user = User::create(
            name,
            cpf,
            birth_date,
            gender,
            marital_status,
            email,
            phone,
            password_hash,
            role,
        );
        assert!(user.can_be_accessed_by(uuid::Uuid::new_v4(), Role::Admin));
    }

    #[test]
    fn should_allow_owner_to_access_own_record() {
        let (name, cpf, birth_date, gender, marital_status, email, phone, password_hash, role) =
            base_props();
        let user = User::create(
            name,
            cpf,
            birth_date,
            gender,
            marital_status,
            email,
            phone,
            password_hash,
            role,
        );
        assert!(user.can_be_accessed_by(user.id, Role::User));
    }

    #[test]
    fn should_deny_other_users_access() {
        let (name, cpf, birth_date, gender, marital_status, email, phone, password_hash, role) =
            base_props();
        let user = User::create(
            name,
            cpf,
            birth_date,
            gender,
            marital_status,
            email,
            phone,
            password_hash,
            role,
        );
        assert!(!user.can_be_accessed_by(uuid::Uuid::new_v4(), Role::User));
    }

    #[test]
    fn should_allow_admin_to_modify_any_user() {
        let (name, cpf, birth_date, gender, marital_status, email, phone, password_hash, role) =
            base_props();
        let user = User::create(
            name,
            cpf,
            birth_date,
            gender,
            marital_status,
            email,
            phone,
            password_hash,
            role,
        );
        assert!(user.can_be_modified_by(uuid::Uuid::new_v4(), Role::Admin));
    }

    #[test]
    fn should_not_be_locked_by_default() {
        let (name, cpf, birth_date, gender, marital_status, email, phone, password_hash, role) =
            base_props();
        let user = User::create(
            name,
            cpf,
            birth_date,
            gender,
            marital_status,
            email,
            phone,
            password_hash,
            role,
        );
        assert!(!user.is_locked());
    }
}
