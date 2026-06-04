pub mod domain;
pub mod application;
pub mod infrastructure;
pub mod presentation;

pub use infrastructure::config::AppConfig;
pub use presentation::build_app;
