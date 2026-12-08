//! Settings. Secret fields are write-only: they are stored in the keychain and never returned.

use crate::AppError;

/// Maximum accepted length for an API key (VirusTotal keys are 64 hex characters).
const MAX_KEY_LEN: usize = 128;

/// Stores the user's VirusTotal API key in the OS keychain. Returns the last four characters
/// for display; the key itself never travels back to the UI.
#[tauri::command]
#[specta::specta]
pub async fn set_vt_key(key: String) -> Result<String, AppError> {
    let key = key.trim();
    if key.is_empty() || key.len() > MAX_KEY_LEN || !key.bytes().all(|b| b.is_ascii_alphanumeric())
    {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("set_vt_key".into()))
}
