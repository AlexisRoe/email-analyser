//! IPC commands, one module per feature. Every command here must be:
//! 1. listed in `build.rs` (generates its permission), and
//! 2. granted in a capability file in `capabilities/` for the windows that need it.
//!
//! Inputs are validated with newtypes and `deny_unknown_fields`; outputs never contain raw
//! message bytes, raw HTML, file paths or secrets.

pub mod app;
pub mod messages;
pub mod settings;

use tauri_specta::{Commands, collect_commands};

pub(crate) fn collect() -> Commands<tauri::Wry> {
    collect_commands![
        app::app_info,
        messages::import_messages,
        messages::list_messages,
        messages::get_report,
        messages::get_safe_body,
        settings::set_vt_key,
    ]
}
