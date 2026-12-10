//! Every app command listed here gets `allow-<command>` / `deny-<command>` permissions generated.
//! Listing a command in the app manifest means it is DENIED unless a capability file in
//! `capabilities/` grants it explicitly. Keep this list in sync with `src/commands/mod.rs`.

const COMMANDS: &[&str] = &[
    "app_info",
    "import_messages",
    "list_messages",
    "get_report",
    "get_safe_body",
    "set_vt_key",
    "reanalyse",
    "set_user_verdict",
    "add_note",
    "delete_note",
    "set_labels",
    "delete_messages",
    "get_headers",
    "get_hex",
    "check_url",
    "upload_attachment",
    "save_attachment_zip",
    "export_report",
    "get_settings",
    "set_settings",
    "get_integrations",
    "clear_vt_key",
    "set_oauth_client_id",
    "set_siem_settings",
    "set_siem_token",
    "test_siem",
    "preview_siem_event",
    "list_accounts",
    "connect_account",
    "disconnect_account",
    "export_my_data",
];

fn main() {
    let attributes = tauri_build::Attributes::new()
        .app_manifest(tauri_build::AppManifest::new().commands(COMMANDS));
    if let Err(err) = tauri_build::try_build(attributes) {
        // Build scripts report errors by panicking; there is no other channel.
        #[allow(clippy::panic)]
        {
            panic!("tauri build failed: {err:#}");
        }
    }
}
