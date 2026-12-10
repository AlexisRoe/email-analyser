//! IPC commands, one module per feature. Every command here must be:
//! 1. listed in `build.rs` (generates its permission), and
//! 2. granted in a capability file in `capabilities/` for the windows that need it.
//!
//! Inputs are validated with newtypes and `deny_unknown_fields`; outputs never contain raw
//! message bytes, raw HTML, file paths or secrets.

pub mod accounts;
pub mod app;
pub mod integrations;
pub mod investigate;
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
        messages::reanalyse,
        messages::set_user_verdict,
        messages::add_note,
        messages::delete_note,
        messages::set_labels,
        messages::delete_messages,
        investigate::get_headers,
        investigate::get_hex,
        investigate::check_url,
        investigate::upload_attachment,
        investigate::save_attachment_zip,
        investigate::export_report,
        settings::set_vt_key,
        settings::get_settings,
        settings::set_settings,
        integrations::get_integrations,
        integrations::clear_vt_key,
        integrations::set_oauth_client_id,
        integrations::set_siem_settings,
        integrations::set_siem_token,
        integrations::test_siem,
        integrations::preview_siem_event,
        accounts::list_accounts,
        accounts::connect_account,
        accounts::disconnect_account,
        accounts::export_my_data,
    ]
}
