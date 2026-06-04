use once_cell::sync::Lazy;
use regex::Regex;
use serde::{Deserialize, Serialize};
use validator::Validate;

use crate::domain::entities::user::{Gender, MaritalStatus, Role};

static CPF_REGEX: Lazy<Regex> = Lazy::new(|| Regex::new(r"^\d{11}$").unwrap());
static DATE_REGEX: Lazy<Regex> = Lazy::new(|| Regex::new(r"^\d{4}-\d{2}-\d{2}$").unwrap());
static PHONE_REGEX: Lazy<Regex> = Lazy::new(|| Regex::new(r"^\+[1-9]\d{1,14}$").unwrap());

#[derive(Debug, Deserialize, Validate)]
pub struct LoginRequest {
    #[validate(email(message = "Email inválido"))]
    pub email: String,
    #[validate(length(min = 8, message = "Senha deve ter no mínimo 8 caracteres"))]
    pub password: String,
}

#[derive(Debug, Deserialize, Validate)]
#[serde(rename_all = "camelCase")]
pub struct RefreshRequest {
    #[validate(length(min = 1, message = "Refresh token é obrigatório"))]
    pub refresh_token: String,
}

#[derive(Debug, Deserialize, Validate)]
#[serde(rename_all = "camelCase")]
pub struct CreateUserRequest {
    #[validate(length(min = 2, max = 120, message = "Nome deve ter entre 2 e 120 caracteres"))]
    pub name: String,
    #[validate(custom(function = "validate_cpf"))]
    pub cpf: String,
    #[validate(custom(function = "validate_date"))]
    pub birth_date: String,
    pub gender: Gender,
    pub marital_status: MaritalStatus,
    #[validate(email(message = "Email inválido"))]
    pub email: String,
    #[validate(custom(function = "validate_phone_opt"))]
    pub phone: Option<String>,
    #[validate(length(min = 8, message = "Senha deve ter no mínimo 8 caracteres"))]
    pub password: String,
    pub role: Option<Role>,
}

#[derive(Debug, Deserialize, Validate)]
#[serde(rename_all = "camelCase")]
pub struct UpdateUserRequest {
    #[validate(length(min = 2, max = 120, message = "Nome deve ter entre 2 e 120 caracteres"))]
    pub name: Option<String>,
    pub birth_date: Option<String>,
    pub gender: Option<Gender>,
    pub marital_status: Option<MaritalStatus>,
    #[validate(email(message = "Email inválido"))]
    pub email: Option<String>,
    pub phone: Option<Option<String>>,
}

impl UpdateUserRequest {
    pub fn validate_extra(&self) -> Result<(), validator::ValidationError> {
        if let Some(ref date) = self.birth_date {
            validate_date(date)?;
        }
        if let Some(Some(ref phone)) = self.phone {
            if !PHONE_REGEX.is_match(phone) {
                return Err(validator::ValidationError::new("Telefone inválido"));
            }
        }
        Ok(())
    }
}

#[derive(Debug, Deserialize, Validate)]
pub struct PaginationQuery {
    #[validate(range(min = 1, message = "Page deve ser >= 1"))]
    #[serde(default = "default_page")]
    pub page: i64,
    #[validate(range(min = 1, max = 100, message = "Limit deve estar entre 1 e 100"))]
    #[serde(default = "default_limit")]
    pub limit: i64,
}

fn default_page() -> i64 {
    1
}

fn default_limit() -> i64 {
    20
}

#[derive(Debug, Serialize)]
pub struct HealthResponse {
    pub status: &'static str,
    pub service: String,
    pub timestamp: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UserListResponse {
    pub data: Vec<crate::domain::entities::user::UserResponse>,
    pub pagination: crate::domain::repositories::PaginationMeta,
}

fn validate_cpf(cpf: &str) -> Result<(), validator::ValidationError> {
    if CPF_REGEX.is_match(cpf) {
        Ok(())
    } else {
        Err(validator::ValidationError::new("CPF deve conter 11 dígitos"))
    }
}

fn validate_date(date: &str) -> Result<(), validator::ValidationError> {
    if DATE_REGEX.is_match(date) {
        Ok(())
    } else {
        Err(validator::ValidationError::new("Data de nascimento inválida"))
    }
}

fn validate_phone_opt(phone: &str) -> Result<(), validator::ValidationError> {
    if PHONE_REGEX.is_match(phone) {
        Ok(())
    } else {
        Err(validator::ValidationError::new("Telefone inválido"))
    }
}
