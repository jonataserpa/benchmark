use async_trait::async_trait;
use axum::extract::{FromRef, FromRequestParts};
use axum::http::{header, request::Parts};

use crate::domain::entities::user::Role;
use crate::presentation::error::AppError;
use crate::presentation::state::AppState;

#[derive(Debug, Clone)]
pub struct AuthUser {
    pub sub: uuid::Uuid,
    pub email: String,
    pub role: Role,
}

pub async fn require_api_key(
    axum::extract::State(state): axum::extract::State<AppState>,
    request: axum::extract::Request,
    next: axum::middleware::Next,
) -> Result<axum::response::Response, AppError> {
    let api_key = request
        .headers()
        .get("x-api-key")
        .and_then(|v| v.to_str().ok());

    if api_key != Some(state.config.api_key.as_str()) {
        return Err(AppError::unauthorized("API Key inválida ou ausente"));
    }

    Ok(next.run(request).await)
}

pub struct RequireAuth(pub AuthUser);

#[async_trait]
impl<S> FromRequestParts<S> for RequireAuth
where
    S: Send + Sync,
    AppState: FromRef<S>,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let state = AppState::from_ref(state);
        let auth_header = parts
            .headers
            .get(header::AUTHORIZATION)
            .and_then(|v| v.to_str().ok());

        let token = auth_header
            .and_then(|h| h.strip_prefix("Bearer "))
            .ok_or_else(|| AppError::unauthorized("Token ausente"))?;

        let payload = state
            .token_service
            .verify_access_token(token)
            .map_err(|_| AppError::unauthorized("Token inválido ou expirado"))?;

        Ok(RequireAuth(AuthUser {
            sub: payload.sub,
            email: payload.email,
            role: payload.role,
        }))
    }
}

pub fn require_role(user: &AuthUser, roles: &[Role]) -> Result<(), AppError> {
    if roles.contains(&user.role) {
        Ok(())
    } else {
        Err(AppError::forbidden("Permissão insuficiente"))
    }
}
