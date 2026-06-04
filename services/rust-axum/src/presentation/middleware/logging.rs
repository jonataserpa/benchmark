use axum::{
    extract::{Request, State},
    middleware::Next,
    response::Response,
};
use std::time::Instant;

use crate::presentation::state::AppState;

#[derive(Clone, Debug)]
pub struct TraceId(pub String);

pub async fn trace_id_middleware(mut request: Request, next: Next) -> Response {
    let trace_id = request
        .headers()
        .get("x-trace-id")
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string())
        .unwrap_or_else(|| uuid::Uuid::new_v4().to_string());

    request.extensions_mut().insert(TraceId(trace_id));
    next.run(request).await
}

pub async fn request_logging_middleware(
    State(state): State<AppState>,
    request: Request,
    next: Next,
) -> Response {
    let method = request.method().clone();
    let path = request.uri().path().to_string();
    let trace_id = request
        .extensions()
        .get::<TraceId>()
        .map(|t| t.0.clone())
        .unwrap_or_default();

    let user_id = request
        .headers()
        .get(axum::http::header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|h| h.strip_prefix("Bearer "))
        .and_then(|token| state.token_service.verify_access_token(token).ok())
        .map(|p| p.sub.to_string());

    let start = Instant::now();
    let response = next.run(request).await;
    let duration_ms = start.elapsed().as_millis() as u64;
    let status_code = response.status().as_u16();

    state.logger.info(
        "request_completed",
        serde_json::json!({
            "traceId": trace_id,
            "method": method.to_string(),
            "path": path,
            "statusCode": status_code,
            "durationMs": duration_ms,
            "userId": user_id,
        }),
    );

    response
}
