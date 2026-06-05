use std::net::SocketAddr;

use rust_axum::infrastructure::config::AppConfig;
use rust_axum::presentation::build_app;
use tokio::net::TcpListener;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let config = AppConfig::from_env().map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e))?;
    let (app, state) = build_app(config.clone()).await?;

    let addr = format!("0.0.0.0:{}", config.port);
    let listener = TcpListener::bind(&addr).await?;

    state.logger.info(
        "server_started",
        serde_json::json!({ "port": config.port }),
    );

    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .await?;
    Ok(())
}
