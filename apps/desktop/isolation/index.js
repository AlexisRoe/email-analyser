// Isolation hook: runs for every IPC message before it is encrypted and sent to the core.
// Reject anything that is not an allowed command or that exceeds the payload size limit.
// The core validates again (newtypes, deny_unknown_fields); this is defence in depth.

// Keep in sync with apps/desktop/src-tauri/build.rs (COMMANDS) plus the core plugins the UI uses.
const ALLOWED_COMMANDS = new Set([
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
  "plugin:event|listen",
  "plugin:event|unlisten",
]);

const MAX_PAYLOAD_BYTES = 64 * 1024;

window.__TAURI_ISOLATION_HOOK__ = (payload) => {
  if (!payload || typeof payload.cmd !== "string" || !ALLOWED_COMMANDS.has(payload.cmd)) {
    throw new Error("IPC command rejected by isolation hook");
  }
  if (JSON.stringify(payload).length > MAX_PAYLOAD_BYTES) {
    throw new Error("IPC payload too large");
  }
  return payload;
};
