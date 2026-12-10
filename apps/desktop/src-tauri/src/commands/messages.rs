//! Message import and investigation. The UI never sees file paths, raw bytes or raw HTML.

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::AppError;
use crate::model::{
    AccountId, AuthResults, Label, MAX_LABELS, MAX_NOTE_CHARS, Note, NoteId, ReputationEntry,
    UserVerdict,
};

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
    /// 0 to 100; `None` while analysing.
    pub score: Option<u8>,
    pub subject: Option<String>,
    pub from: Option<String>,
    /// RFC 3339.
    pub date: Option<String>,
    pub size: u32,
    pub user_verdict: Option<UserVerdict>,
    pub labels: Vec<Label>,
    pub has_note: bool,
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
    pub auth: Option<AuthResults>,
    pub reputation: Vec<ReputationEntry>,
    /// 0 to 100, from `scoring::combine`.
    pub score: u8,
    pub user_verdict: Option<UserVerdict>,
    pub labels: Vec<Label>,
    /// Newest first.
    pub notes: Vec<Note>,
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

/// What `delete_messages` removes. Bulk scopes cascade to every dependent row.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize, Type)]
#[serde(tag = "scope", rename_all = "snake_case", deny_unknown_fields)]
pub enum DeleteScope {
    /// These messages (1 to 500).
    Messages { ids: Vec<MessageId> },
    /// Every message from one sender address.
    Sender { address: String },
    /// Every message fetched from one connected account, plus its tokens.
    Account { id: AccountId },
    /// Everything the app stores.
    All,
}

const MAX_DELETE_IDS: usize = 500;
const MAX_ADDRESS_LEN: usize = 320;

impl DeleteScope {
    fn is_valid(&self) -> bool {
        match self {
            Self::Messages { ids } => (1..=MAX_DELETE_IDS).contains(&ids.len()),
            Self::Sender { address } => {
                !address.is_empty()
                    && address.len() <= MAX_ADDRESS_LEN
                    && !address.chars().any(char::is_control)
            }
            Self::Account { .. } | Self::All => true,
        }
    }
}

/// Runs the analysis again (new report revision, `auth_result` untouched).
#[tauri::command]
#[specta::specta]
pub async fn reanalyse(id: MessageId) -> Result<(), AppError> {
    let _ = id;
    Err(AppError::NotImplemented("reanalyse".into()))
}

/// Sets or clears the analyst's own verdict.
#[tauri::command]
#[specta::specta]
pub async fn set_user_verdict(id: MessageId, verdict: Option<UserVerdict>) -> Result<(), AppError> {
    let _ = (id, verdict);
    Err(AppError::NotImplemented("set_user_verdict".into()))
}

/// Adds a note (Markdown text) to a message; the core sets id and date. Returns the stored note.
/// Rejects blank and oversized text.
#[tauri::command]
#[specta::specta]
pub async fn add_note(id: MessageId, text: String) -> Result<Note, AppError> {
    let _ = id;
    if text.trim().is_empty() || text.chars().count() > MAX_NOTE_CHARS {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("add_note".into()))
}

/// Deletes one note of a message.
#[tauri::command]
#[specta::specta]
pub async fn delete_note(id: MessageId, note: NoteId) -> Result<(), AppError> {
    let _ = (id, note);
    Err(AppError::NotImplemented("delete_note".into()))
}

/// Replaces the labels of a message.
#[tauri::command]
#[specta::specta]
pub async fn set_labels(id: MessageId, labels: Vec<Label>) -> Result<(), AppError> {
    let _ = id;
    if labels.len() > MAX_LABELS || !labels.iter().all(Label::is_valid) {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("set_labels".into()))
}

/// Deletes messages and everything derived from them. Returns the number of messages removed.
#[tauri::command]
#[specta::specta]
pub async fn delete_messages(scope: DeleteScope) -> Result<u32, AppError> {
    if !scope.is_valid() {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("delete_messages".into()))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn id() -> MessageId {
        MessageId::try_from("a".repeat(64)).unwrap_or_else(|_| unreachable!())
    }

    #[test]
    fn delete_scope_bounds() {
        assert!(DeleteScope::All.is_valid());
        assert!(DeleteScope::Messages { ids: vec![id()] }.is_valid());
        assert!(!DeleteScope::Messages { ids: vec![] }.is_valid());
        assert!(!DeleteScope::Messages { ids: vec![id(); MAX_DELETE_IDS + 1] }.is_valid());
        assert!(DeleteScope::Sender { address: "a@example.org".into() }.is_valid());
        assert!(!DeleteScope::Sender { address: String::new() }.is_valid());
        assert!(!DeleteScope::Sender { address: "x".repeat(MAX_ADDRESS_LEN + 1) }.is_valid());
        assert!(!DeleteScope::Sender { address: "a\nb".into() }.is_valid());
    }

    #[tokio::test]
    async fn add_note_rejects_blank_and_oversized_text() {
        let long = "x".repeat(MAX_NOTE_CHARS + 1);
        assert_eq!(add_note(id(), long).await, Err(AppError::InvalidInput));
        assert_eq!(add_note(id(), String::new()).await, Err(AppError::InvalidInput));
        assert_eq!(add_note(id(), " \n\t".into()).await, Err(AppError::InvalidInput));
    }

    #[tokio::test]
    async fn set_labels_rejects_too_many_and_bad_names() {
        let ok = Label { name: "work".into(), color: crate::model::LabelColor::Blue };
        let many = vec![ok.clone(); MAX_LABELS + 1];
        assert_eq!(set_labels(id(), many).await, Err(AppError::InvalidInput));
        let bad = Label { name: String::new(), ..ok };
        assert_eq!(set_labels(id(), vec![bad]).await, Err(AppError::InvalidInput));
    }

    #[tokio::test]
    async fn set_labels_and_note_pass_validation() {
        assert!(matches!(add_note(id(), "ok".into()).await, Err(AppError::NotImplemented(_))));
        let max = "x".repeat(MAX_NOTE_CHARS);
        assert!(matches!(add_note(id(), max).await, Err(AppError::NotImplemented(_))));
        let note = NoteId::try_from("123e4567-e89b-12d3-a456-426614174000".to_owned())
            .unwrap_or_else(|_| unreachable!());
        assert!(matches!(delete_note(id(), note).await, Err(AppError::NotImplemented(_))));
        assert!(matches!(set_labels(id(), vec![]).await, Err(AppError::NotImplemented(_))));
    }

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
