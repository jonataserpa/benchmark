#[derive(Debug, Clone)]
pub struct AppConfig {
    pub port: u16,
    pub service_name: String,
    pub database_url: String,
    pub api_key: String,
    pub jwt_private_key: String,
    pub jwt_public_key: String,
    pub jwt_access_expires_in: i64,
    pub jwt_refresh_expires_in: i64,
    pub bcrypt_rounds: u32,
    pub cors_origin: String,
    pub rate_limit_max: u64,
    pub rate_limit_window_ms: u64,
    pub admin_email: String,
    pub admin_password: String,
}

impl AppConfig {
    pub fn from_env() -> Result<Self, String> {
        dotenvy::dotenv().ok();

        Ok(Self {
            port: std::env::var("PORT")
                .unwrap_or_else(|_| "3004".to_string())
                .parse()
                .map_err(|_| "Invalid PORT".to_string())?,
            service_name: std::env::var("SERVICE_NAME").unwrap_or_else(|_| "rust-axum".to_string()),
            database_url: require_env("DATABASE_URL")?,
            api_key: require_env("API_KEY")?,
            jwt_private_key: std::env::var("JWT_PRIVATE_KEY").unwrap_or_default(),
            jwt_public_key: std::env::var("JWT_PUBLIC_KEY").unwrap_or_default(),
            jwt_access_expires_in: std::env::var("JWT_ACCESS_EXPIRES_IN")
                .unwrap_or_else(|_| "900".to_string())
                .parse()
                .map_err(|_| "Invalid JWT_ACCESS_EXPIRES_IN".to_string())?,
            jwt_refresh_expires_in: std::env::var("JWT_REFRESH_EXPIRES_IN")
                .unwrap_or_else(|_| "604800".to_string())
                .parse()
                .map_err(|_| "Invalid JWT_REFRESH_EXPIRES_IN".to_string())?,
            bcrypt_rounds: std::env::var("BCRYPT_ROUNDS")
                .unwrap_or_else(|_| "12".to_string())
                .parse()
                .map_err(|_| "Invalid BCRYPT_ROUNDS".to_string())?,
            cors_origin: std::env::var("CORS_ORIGIN")
                .unwrap_or_else(|_| "http://localhost:3000".to_string()),
            rate_limit_max: std::env::var("RATE_LIMIT_MAX")
                .unwrap_or_else(|_| "100".to_string())
                .parse()
                .map_err(|_| "Invalid RATE_LIMIT_MAX".to_string())?,
            rate_limit_window_ms: std::env::var("RATE_LIMIT_WINDOW_MS")
                .unwrap_or_else(|_| "60000".to_string())
                .parse()
                .map_err(|_| "Invalid RATE_LIMIT_WINDOW_MS".to_string())?,
            admin_email: std::env::var("ADMIN_EMAIL")
                .unwrap_or_else(|_| "admin@benchmark.local".to_string()),
            admin_password: std::env::var("ADMIN_PASSWORD")
                .unwrap_or_else(|_| "Admin@123456".to_string()),
        })
    }
}

fn require_env(key: &str) -> Result<String, String> {
    std::env::var(key).map_err(|_| format!("Missing required environment variable: {key}"))
}
