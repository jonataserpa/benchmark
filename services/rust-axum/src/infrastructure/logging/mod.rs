use serde::Serialize;

#[derive(Serialize)]
struct LogEntry<'a> {
    timestamp: String,
    level: &'a str,
    service: &'a str,
    message: &'a str,
    #[serde(flatten)]
    context: serde_json::Value,
}

pub struct Logger {
    service: String,
}

impl Logger {
    pub fn new(service: impl Into<String>) -> Self {
        Self {
            service: service.into(),
        }
    }

    fn emit(&self, level: &str, message: &str, context: serde_json::Value) {
        let entry = LogEntry {
            timestamp: chrono::Utc::now().to_rfc3339(),
            level,
            service: &self.service,
            message,
            context,
        };
        let output = serde_json::to_string(&entry).unwrap_or_else(|_| message.to_string());
        match level {
            "error" => eprintln!("{output}"),
            _ => println!("{output}"),
        }
    }

    pub fn info(&self, message: &str, context: serde_json::Value) {
        self.emit("info", message, context);
    }

    pub fn warn(&self, message: &str, context: serde_json::Value) {
        self.emit("warn", message, context);
    }

    pub fn error(&self, message: &str, context: serde_json::Value) {
        self.emit("error", message, context);
    }

    pub fn debug(&self, message: &str, context: serde_json::Value) {
        self.emit("debug", message, context);
    }
}
