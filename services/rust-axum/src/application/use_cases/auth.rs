use std::sync::Arc;
use uuid::Uuid;

use crate::domain::entities::user::{Role, User};
use crate::domain::errors::DomainError;
use crate::domain::repositories::{
    PaginatedResult, PasswordHasher, RefreshTokenRepository, TokenPayload, TokenService,
    UpdateUserData, UserRepository,
};

const MAX_FAILED_LOGINS: i32 = 5;
const LOCKOUT_MINUTES: i64 = 15;

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TokenResponse {
    pub access_token: String,
    pub refresh_token: String,
    pub expires_in: i64,
}

pub struct LoginUseCase {
    user_repo: Arc<dyn UserRepository>,
    refresh_token_repo: Arc<dyn RefreshTokenRepository>,
    password_hasher: Arc<dyn PasswordHasher>,
    token_service: Arc<dyn TokenService>,
    access_expires_in: i64,
    refresh_expires_in: i64,
}

impl LoginUseCase {
    pub fn new(
        user_repo: Arc<dyn UserRepository>,
        refresh_token_repo: Arc<dyn RefreshTokenRepository>,
        password_hasher: Arc<dyn PasswordHasher>,
        token_service: Arc<dyn TokenService>,
        access_expires_in: i64,
        refresh_expires_in: i64,
    ) -> Self {
        Self {
            user_repo,
            refresh_token_repo,
            password_hasher,
            token_service,
            access_expires_in,
            refresh_expires_in,
        }
    }

    pub async fn execute(&self, email: &str, password: &str) -> Result<TokenResponse, DomainError> {
        let user = self
            .user_repo
            .find_by_email(&email.to_lowercase())
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?
            .ok_or_else(|| DomainError::new("UNAUTHORIZED", "Credenciais inválidas"))?;

        if user.is_locked() {
            return Err(DomainError::new(
                "UNAUTHORIZED",
                "Conta bloqueada temporariamente",
            ));
        }

        let valid = self
            .password_hasher
            .compare(password, &user.password_hash)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;

        if !valid {
            let updated = self
                .user_repo
                .increment_failed_logins(user.id)
                .await
                .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;

            if updated.failed_logins >= MAX_FAILED_LOGINS {
                let until = chrono::Utc::now() + chrono::Duration::minutes(LOCKOUT_MINUTES);
                self.user_repo
                    .lock_account(user.id, until)
                    .await
                    .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;
            }

            return Err(DomainError::new("UNAUTHORIZED", "Credenciais inválidas"));
        }

        self.user_repo
            .reset_failed_logins(user.id)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;

        self.issue_tokens(&user).await
    }

    async fn issue_tokens(&self, user: &User) -> Result<TokenResponse, DomainError> {
        let access_token = self
            .token_service
            .generate_access_token(&TokenPayload {
                sub: user.id,
                email: user.email.clone(),
                role: user.role,
            })
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;

        let refresh_token = self.token_service.generate_refresh_token();
        let expires_at =
            chrono::Utc::now() + chrono::Duration::seconds(self.refresh_expires_in);

        self.refresh_token_repo
            .create(user.id, &refresh_token, expires_at)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;

        Ok(TokenResponse {
            access_token,
            refresh_token,
            expires_in: self.access_expires_in,
        })
    }
}

pub struct RefreshTokenUseCase {
    user_repo: Arc<dyn UserRepository>,
    refresh_token_repo: Arc<dyn RefreshTokenRepository>,
    token_service: Arc<dyn TokenService>,
    access_expires_in: i64,
    refresh_expires_in: i64,
}

impl RefreshTokenUseCase {
    pub fn new(
        user_repo: Arc<dyn UserRepository>,
        refresh_token_repo: Arc<dyn RefreshTokenRepository>,
        token_service: Arc<dyn TokenService>,
        access_expires_in: i64,
        refresh_expires_in: i64,
    ) -> Self {
        Self {
            user_repo,
            refresh_token_repo,
            token_service,
            access_expires_in,
            refresh_expires_in,
        }
    }

    pub async fn execute(&self, refresh_token: &str) -> Result<TokenResponse, DomainError> {
        let stored = self
            .refresh_token_repo
            .find_by_token(refresh_token)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?
            .ok_or_else(|| {
                DomainError::new("UNAUTHORIZED", "Refresh token inválido ou expirado")
            })?;

        if stored.expires_at < chrono::Utc::now() {
            return Err(DomainError::new(
                "UNAUTHORIZED",
                "Refresh token inválido ou expirado",
            ));
        }

        let user = self
            .user_repo
            .find_by_id(stored.user_id)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?
            .ok_or_else(|| DomainError::new("UNAUTHORIZED", "Usuário não encontrado"))?;

        self.refresh_token_repo
            .delete_by_token(refresh_token)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;

        let access_token = self
            .token_service
            .generate_access_token(&TokenPayload {
                sub: user.id,
                email: user.email.clone(),
                role: user.role,
            })
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;

        let new_refresh_token = self.token_service.generate_refresh_token();
        let expires_at =
            chrono::Utc::now() + chrono::Duration::seconds(self.refresh_expires_in);

        self.refresh_token_repo
            .create(user.id, &new_refresh_token, expires_at)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;

        Ok(TokenResponse {
            access_token,
            refresh_token: new_refresh_token,
            expires_in: self.access_expires_in,
        })
    }
}

pub struct GetUserUseCase {
    user_repo: Arc<dyn UserRepository>,
}

impl GetUserUseCase {
    pub fn new(user_repo: Arc<dyn UserRepository>) -> Self {
        Self { user_repo }
    }

    pub async fn execute(
        &self,
        id: Uuid,
        requester_id: Uuid,
        requester_role: Role,
    ) -> Result<User, DomainError> {
        let user = self
            .user_repo
            .find_by_id(id)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?
            .ok_or_else(|| DomainError::new("NOT_FOUND", "Usuário não encontrado"))?;

        if !user.can_be_accessed_by(requester_id, requester_role) {
            return Err(DomainError::new("FORBIDDEN", "Acesso negado"));
        }

        Ok(user)
    }
}

pub struct ListUsersUseCase {
    user_repo: Arc<dyn UserRepository>,
}

impl ListUsersUseCase {
    pub fn new(user_repo: Arc<dyn UserRepository>) -> Self {
        Self { user_repo }
    }

    pub async fn execute(
        &self,
        page: i64,
        limit: i64,
    ) -> Result<PaginatedResult<User>, DomainError> {
        self.user_repo
            .find_all(crate::domain::repositories::PaginationParams { page, limit })
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))
    }
}

pub struct UpdateUserUseCase {
    user_repo: Arc<dyn UserRepository>,
}

impl UpdateUserUseCase {
    pub fn new(user_repo: Arc<dyn UserRepository>) -> Self {
        Self { user_repo }
    }

    pub async fn execute(
        &self,
        id: Uuid,
        name: Option<String>,
        birth_date: Option<&str>,
        gender: Option<crate::domain::entities::user::Gender>,
        marital_status: Option<crate::domain::entities::user::MaritalStatus>,
        email: Option<String>,
        phone: Option<Option<String>>,
        requester_id: Uuid,
        requester_role: Role,
    ) -> Result<User, DomainError> {
        let user = self
            .user_repo
            .find_by_id(id)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?
            .ok_or_else(|| DomainError::new("NOT_FOUND", "Usuário não encontrado"))?;

        if !user.can_be_modified_by(requester_id, requester_role) {
            return Err(DomainError::new("FORBIDDEN", "Acesso negado"));
        }

        if let Some(ref new_email) = email {
            if new_email.to_lowercase() != user.email {
                if self
                    .user_repo
                    .find_by_email(new_email)
                    .await
                    .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?
                    .is_some()
                {
                    return Err(DomainError::new("CONFLICT", "Email já cadastrado"));
                }
            }
        }

        let parsed_birth_date = match birth_date {
            Some(d) => Some(
                chrono::NaiveDate::parse_from_str(d, "%Y-%m-%d").map_err(|_| {
                    DomainError::new("VALIDATION_ERROR", "Data de nascimento inválida")
                })?,
            ),
            None => None,
        };

        let data = UpdateUserData {
            name,
            birth_date: parsed_birth_date,
            gender,
            marital_status,
            email,
            phone,
        };

        self.user_repo
            .update(id, data)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))
    }
}

pub struct DeleteUserUseCase {
    user_repo: Arc<dyn UserRepository>,
}

impl DeleteUserUseCase {
    pub fn new(user_repo: Arc<dyn UserRepository>) -> Self {
        Self { user_repo }
    }

    pub async fn execute(&self, id: Uuid) -> Result<(), DomainError> {
        let exists = self
            .user_repo
            .find_by_id(id)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;

        if exists.is_none() {
            return Err(DomainError::new("NOT_FOUND", "Usuário não encontrado"));
        }

        self.user_repo
            .delete(id)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))
    }
}
