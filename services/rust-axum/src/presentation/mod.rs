pub mod dto;
pub mod error;
pub mod middleware;
pub mod routes;
pub mod state;

use std::sync::Arc;

use axum::{
    middleware::{from_fn, from_fn_with_state},
    routing::{get, post},
    Router,
};
use sqlx::postgres::PgPoolOptions;
use tower_governor::{governor::GovernorConfigBuilder, GovernorLayer};
use tower_http::cors::{Any, CorsLayer};
use tower_http::set_header::SetResponseHeaderLayer;

use crate::application::use_cases::auth::{
    DeleteUserUseCase, GetUserUseCase, ListUsersUseCase, LoginUseCase, RefreshTokenUseCase,
    UpdateUserUseCase,
};
use crate::application::use_cases::create_user::CreateUserUseCase;
use crate::infrastructure::auth::bcrypt::BcryptPasswordHasher;
use crate::infrastructure::auth::jwt::JwtTokenService;
use crate::infrastructure::config::AppConfig;
use crate::infrastructure::database::{
    SqlxRefreshTokenRepository, SqlxUserRepository,
};
use crate::infrastructure::logging::Logger;
use crate::presentation::middleware::auth::require_api_key;
use crate::presentation::middleware::logging::{request_logging_middleware, trace_id_middleware};
use crate::presentation::routes::{
    create_user, delete_user, get_user, health, list_users, login, refresh, update_user,
};
use crate::presentation::state::AppState;

pub async fn build_app(config: AppConfig) -> Result<(Router, AppState), Box<dyn std::error::Error + Send + Sync>> {
    let pool = PgPoolOptions::new()
        .max_connections(10)
        .connect(&config.database_url)
        .await?;

    sqlx::migrate!().run(&pool).await?;

    let password_hasher = Arc::new(BcryptPasswordHasher::new(config.bcrypt_rounds));
    let token_service: Arc<dyn crate::domain::repositories::TokenService> =
        Arc::new(JwtTokenService::new(
            &config.jwt_private_key,
            &config.jwt_public_key,
            config.jwt_access_expires_in,
        )?);

    let user_repo = Arc::new(SqlxUserRepository::new(pool.clone()));
    let refresh_token_repo = Arc::new(SqlxRefreshTokenRepository::new(pool));

    let logger = Arc::new(Logger::new(config.service_name.clone()));

    let state = AppState {
        config: config.clone(),
        logger: logger.clone(),
        login_use_case: Arc::new(LoginUseCase::new(
            user_repo.clone(),
            refresh_token_repo.clone(),
            password_hasher.clone(),
            token_service.clone(),
            config.jwt_access_expires_in,
            config.jwt_refresh_expires_in,
        )),
        refresh_token_use_case: Arc::new(RefreshTokenUseCase::new(
            user_repo.clone(),
            refresh_token_repo.clone(),
            token_service.clone(),
            config.jwt_access_expires_in,
            config.jwt_refresh_expires_in,
        )),
        create_user_use_case: Arc::new(CreateUserUseCase::new(
            user_repo.clone(),
            password_hasher.clone(),
        )),
        get_user_use_case: Arc::new(GetUserUseCase::new(user_repo.clone())),
        list_users_use_case: Arc::new(ListUsersUseCase::new(user_repo.clone())),
        update_user_use_case: Arc::new(UpdateUserUseCase::new(user_repo.clone())),
        delete_user_use_case: Arc::new(DeleteUserUseCase::new(user_repo.clone())),
        token_service: token_service.clone(),
    };

    let window_ms = config.rate_limit_window_ms.max(1) as u64;
    let max_requests = config.rate_limit_max.max(1) as u64;
    // tower_governor: period = intervalo entre tokens; burst = cota na janela.
    // Ex.: 5000 req / 60s → 1 token a cada 12ms, burst 5000.
    let refill_interval_ms = (window_ms / max_requests).max(1);

    let governor_conf = GovernorConfigBuilder::default()
        .per_millisecond(refill_interval_ms)
        .burst_size(config.rate_limit_max as u32)
        .finish()
        .ok_or("Failed to build rate limiter config")?;

    let cors = CorsLayer::new()
        .allow_origin(config.cors_origin.parse::<http::HeaderValue>().unwrap_or_else(|_| {
            http::HeaderValue::from_static("http://localhost:3000")
        }))
        .allow_methods(Any)
        .allow_headers(Any);

    let security_headers = (
        SetResponseHeaderLayer::overriding(
            http::header::STRICT_TRANSPORT_SECURITY,
            http::HeaderValue::from_static("max-age=31536000; includeSubDomains"),
        ),
        SetResponseHeaderLayer::overriding(
            http::header::X_FRAME_OPTIONS,
            http::HeaderValue::from_static("DENY"),
        ),
        SetResponseHeaderLayer::overriding(
            http::header::HeaderName::from_static("x-content-type-options"),
            http::HeaderValue::from_static("nosniff"),
        ),
        SetResponseHeaderLayer::overriding(
            http::header::CONTENT_SECURITY_POLICY,
            http::HeaderValue::from_static("default-src 'self'"),
        ),
    );

    let governor_layer = GovernorLayer {
        config: Arc::new(governor_conf),
    };

    let rate_limited = Router::new()
        .route("/health", get(health))
        .route(
            "/auth/login",
            post(login).route_layer(from_fn_with_state(state.clone(), require_api_key)),
        )
        .route("/auth/refresh", post(refresh))
        .route("/users", get(list_users))
        .route("/users/:id", get(get_user).put(update_user).delete(delete_user))
        .layer(governor_layer);

    let api_routes = Router::new()
        .merge(rate_limited)
        .route("/users", post(create_user));

    let app = Router::new()
        .nest("/api/v1", api_routes)
        .layer(cors)
        .layer(security_headers.0)
        .layer(security_headers.1)
        .layer(security_headers.2)
        .layer(security_headers.3)
        .layer(from_fn_with_state(state.clone(), request_logging_middleware))
        .layer(from_fn(trace_id_middleware))
        .with_state(state.clone());

    Ok((app, state))
}
