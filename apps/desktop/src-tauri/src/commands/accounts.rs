//! Connected mail accounts and data export. OAuth runs in the system browser, driven by the core;
//! tokens go straight to the keychain and never reach the UI.

use serde::Serialize;
use specta::Type;

use crate::AppError;
use crate::model::{AccountId, Provider};

/// A connected Gmail or Microsoft account. No tokens.
#[derive(Debug, Clone, Serialize, Type)]
pub struct Account {
    pub id: AccountId,
    pub provider: Provider,
    /// Mailbox address as reported by the provider.
    pub address: String,
    /// RFC 3339 time of the sign-in.
    pub connected_at: String,
    /// The refresh token expired (e.g. Gmail "Testing" projects after 7 days): sign in again.
    pub needs_reauth: bool,
}

/// Lists connected accounts.
#[tauri::command]
#[specta::specta]
pub async fn list_accounts() -> Result<Vec<Account>, AppError> {
    Err(AppError::NotImplemented("list_accounts".into()))
}

/// Signs in with the provider (system browser, PKCE) using the client ID from Settings.
#[tauri::command]
#[specta::specta]
pub async fn connect_account(provider: Provider) -> Result<Account, AppError> {
    let _ = provider;
    Err(AppError::NotImplemented("connect_account".into()))
}

/// Disconnects an account and deletes its tokens; messages already imported stay.
#[tauri::command]
#[specta::specta]
pub async fn disconnect_account(id: AccountId) -> Result<(), AppError> {
    let _ = id;
    Err(AppError::NotImplemented("disconnect_account".into()))
}

/// "Export my data" (GDPR Art. 15/20): the core asks where to save and writes a ZIP with all
/// reports as JSON and the stored `.eml` files. `false` if the user cancelled; no path returned.
#[tauri::command]
#[specta::specta]
pub async fn export_my_data() -> Result<bool, AppError> {
    Err(AppError::NotImplemented("export_my_data".into()))
}
