use axum::{
    extract::{Extension, Path, Query, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use chrono::Utc;
use uuid::Uuid;
use validator::Validate;

use crate::domain::entities::user::Role;
use crate::presentation::dto::{
    CreateUserRequest, HealthResponse, LoginRequest, PaginationQuery, RefreshRequest,
    UpdateUserRequest, UserListResponse,
};
use crate::presentation::error::{validation_errors_to_details, AppError, ErrorDetail};
use crate::presentation::middleware::auth::{require_role, RequireAuth};
use crate::presentation::middleware::logging::TraceId;
use crate::presentation::state::AppState;

pub async fn health(State(state): State<AppState>) -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok",
        service: state.config.service_name.clone(),
        timestamp: Utc::now().to_rfc3339(),
    })
}

pub async fn login(
    State(state): State<AppState>,
    Extension(trace): Extension<TraceId>,
    Json(body): Json<LoginRequest>,
) -> Result<impl IntoResponse, AppError> {
    body.validate()
        .map_err(|e| AppError::validation("Dados inválidos", validation_errors_to_details(&e)))?;

    let result = state
        .login_use_case
        .execute(&body.email, &body.password)
        .await
        .map_err(AppError::from_domain)?;

    state.logger.info(
        "login_success",
        serde_json::json!({ "traceId": trace.0 }),
    );

    Ok(Json(result))
}

pub async fn refresh(
    State(state): State<AppState>,
    Json(body): Json<RefreshRequest>,
) -> Result<impl IntoResponse, AppError> {
    body.validate()
        .map_err(|e| AppError::validation("Dados inválidos", validation_errors_to_details(&e)))?;

    let result = state
        .refresh_token_use_case
        .execute(&body.refresh_token)
        .await
        .map_err(AppError::from_domain)?;

    Ok(Json(result))
}

pub async fn create_user(
    State(state): State<AppState>,
    RequireAuth(auth): RequireAuth,
    Extension(trace): Extension<TraceId>,
    Json(body): Json<CreateUserRequest>,
) -> Result<impl IntoResponse, AppError> {
    require_role(&auth, &[Role::Admin])?;
    body.validate()
        .map_err(|e| AppError::validation("Dados inválidos", validation_errors_to_details(&e)))?;

    let user = state
        .create_user_use_case
        .execute(
            body.name,
            body.cpf,
            &body.birth_date,
            body.gender,
            body.marital_status,
            body.email,
            body.phone,
            body.password,
            body.role,
        )
        .await
        .map_err(AppError::from_domain)?;

    state.logger.info(
        "user_created",
        serde_json::json!({ "traceId": trace.0, "userId": user.id }),
    );

    Ok((StatusCode::CREATED, Json(user.to_response())))
}

pub async fn list_users(
    State(state): State<AppState>,
    RequireAuth(auth): RequireAuth,
    Query(query): Query<PaginationQuery>,
) -> Result<impl IntoResponse, AppError> {
    require_role(&auth, &[Role::Admin, Role::Operator])?;
    query
        .validate()
        .map_err(|e| AppError::validation("Dados inválidos", validation_errors_to_details(&e)))?;

    let result = state
        .list_users_use_case
        .execute(query.page, query.limit)
        .await
        .map_err(AppError::from_domain)?;

    Ok(Json(UserListResponse {
        data: result.data.iter().map(|u| u.to_response()).collect(),
        pagination: result.pagination,
    }))
}

pub async fn get_user(
    State(state): State<AppState>,
    RequireAuth(auth): RequireAuth,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse, AppError> {
    let user = state
        .get_user_use_case
        .execute(id, auth.sub, auth.role)
        .await
        .map_err(AppError::from_domain)?;

    Ok(Json(user.to_response()))
}

pub async fn update_user(
    State(state): State<AppState>,
    RequireAuth(auth): RequireAuth,
    Extension(trace): Extension<TraceId>,
    Path(id): Path<Uuid>,
    Json(body): Json<UpdateUserRequest>,
) -> Result<impl IntoResponse, AppError> {
    body.validate()
        .map_err(|e| AppError::validation("Dados inválidos", validation_errors_to_details(&e)))?;
    body.validate_extra()
        .map_err(|e| AppError::validation("Dados inválidos", vec![ErrorDetail {
            field: "birthDate".to_string(),
            message: e.to_string(),
        }]))?;

    let user = state
        .update_user_use_case
        .execute(
            id,
            body.name,
            body.birth_date.as_deref(),
            body.gender,
            body.marital_status,
            body.email,
            body.phone,
            auth.sub,
            auth.role,
        )
        .await
        .map_err(AppError::from_domain)?;

    state.logger.info(
        "user_updated",
        serde_json::json!({ "traceId": trace.0, "userId": id }),
    );

    Ok(Json(user.to_response()))
}

pub async fn delete_user(
    State(state): State<AppState>,
    RequireAuth(auth): RequireAuth,
    Extension(trace): Extension<TraceId>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse, AppError> {
    require_role(&auth, &[Role::Admin])?;

    state
        .delete_user_use_case
        .execute(id)
        .await
        .map_err(AppError::from_domain)?;

    state.logger.info(
        "user_deleted",
        serde_json::json!({ "traceId": trace.0, "userId": id }),
    );

    Ok(StatusCode::NO_CONTENT)
}
