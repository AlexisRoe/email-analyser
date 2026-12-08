use serde::Serialize;
use specta::Type;

/// Versions shown in the About screen and used to detect stale reports.
#[derive(Debug, Clone, Serialize, Type)]
pub struct AppInfo {
    pub app_version: String,
    pub engine_version: String,
    pub rules_version: u32,
}

/// Returns app, engine and rules versions.
#[tauri::command]
#[specta::specta]
#[must_use]
pub fn app_info() -> AppInfo {
    AppInfo {
        app_version: env!("CARGO_PKG_VERSION").to_owned(),
        engine_version: engine::ENGINE_VERSION.to_owned(),
        rules_version: engine::RULES_VERSION,
    }
}
