//! Message import and investigation. The UI never sees file paths, raw bytes or raw HTML.

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::AppError;

/// Opaque message identifier (lower-case hex SHA-256 of the raw message).
/// Validated on deserialisation, so a command never receives a malformed id.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, Type)]
#[serde(try_from = "String", into = "String")]
#[specta(transparent)]
pub struct MessageId(String);

impl TryFrom<String> for MessageId {
    type Error = &'static str;

    fn try_from(value: String) -> Result<Self, Self::Error> {
        let valid =
            value.len() == 64 && value.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'));
        if valid { Ok(Self(value)) } else { Err("invalid message id") }
    }
}

impl From<MessageId> for String {
    fn from(id: MessageId) -> Self {
        id.0
    }
}

/// Processing state of a message.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum Status {
    Analysing,
    Done,
    Failed,
}

/// Indexed metadata for the message list. Bodies are not decrypted for the list.
#[derive(Debug, Clone, Serialize, Type)]
pub struct MessageSummary {
    pub id: MessageId,
    pub status: Status,
    pub verdict: engine::Verdict,
}

/// Cursor-based list request.
#[derive(Debug, Clone, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct ListQuery {
    pub cursor: Option<String>,
    pub limit: u32,
}

/// Stored report plus staleness flag.
#[derive(Debug, Clone, Serialize, Type)]
pub struct StoredReport {
    pub report: engine::Report,
    /// True when engine or rules changed since the report was created; a re-analysis runs.
    pub stale: bool,
}

/// Opens the core's file dialog and imports the chosen `.eml` files.
/// The core gets the paths; the UI only gets ids.
#[tauri::command]
#[specta::specta]
pub async fn import_messages() -> Result<Vec<MessageId>, AppError> {
    Err(AppError::NotImplemented("import_messages".into()))
}

/// Lists messages from the encrypted store's metadata index.
#[tauri::command]
#[specta::specta]
pub async fn list_messages(query: ListQuery) -> Result<Vec<MessageSummary>, AppError> {
    if query.limit == 0 || query.limit > 500 {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("list_messages".into()))
}

/// Returns the stored report (verdict, findings, auth results). Renders nothing from the email.
#[tauri::command]
#[specta::specta]
pub async fn get_report(id: MessageId) -> Result<StoredReport, AppError> {
    let _ = id;
    Err(AppError::NotImplemented("get_report".into()))
}

/// Returns sanitised HTML for the sandboxed iframe. Never raw HTML.
#[tauri::command]
#[specta::specta]
pub async fn get_safe_body(id: MessageId) -> Result<String, AppError> {
    let _ = id;
    Err(AppError::NotImplemented("get_safe_body".into()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn message_id_accepts_sha256_hex() {
        assert!(MessageId::try_from("a".repeat(64)).is_ok());
    }

    #[test]
    fn message_id_rejects_everything_else() {
        for bad in
            ["", "abc", &"A".repeat(64), &"g".repeat(64), &"a".repeat(65), "../../etc/passwd"]
        {
            assert!(MessageId::try_from(bad.to_owned()).is_err(), "{bad}");
        }
    }
}
