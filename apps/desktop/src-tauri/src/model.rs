//! Types shared by several commands. Inputs are validated on deserialisation (newtypes) so a
//! command never receives a malformed value; outputs carry no raw bytes, HTML, paths or secrets.

use serde::{Deserialize, Serialize};
use specta::Type;

/// Maximum length of a note, in characters.
pub const MAX_NOTE_CHARS: usize = 10_000;
/// Maximum number of labels on one message.
pub const MAX_LABELS: usize = 10;
/// Maximum length of a label name or header-group name, in characters.
pub const MAX_NAME_CHARS: usize = 64;

/// Identifier of an attachment (a UUID, equal to its `blob.id`). Validated on deserialisation.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, Type)]
#[serde(try_from = "String", into = "String")]
#[specta(transparent)]
pub struct AttachmentId(String);

impl TryFrom<String> for AttachmentId {
    type Error = &'static str;

    fn try_from(value: String) -> Result<Self, Self::Error> {
        if is_uuid(&value) { Ok(Self(value)) } else { Err("invalid attachment id") }
    }
}

impl From<AttachmentId> for String {
    fn from(id: AttachmentId) -> Self {
        id.0
    }
}

/// Identifier of a case note (a UUID). Validated on deserialisation.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, Type)]
#[serde(try_from = "String", into = "String")]
#[specta(transparent)]
pub struct NoteId(String);

impl TryFrom<String> for NoteId {
    type Error = &'static str;

    fn try_from(value: String) -> Result<Self, Self::Error> {
        if is_uuid(&value) { Ok(Self(value)) } else { Err("invalid note id") }
    }
}

impl From<NoteId> for String {
    fn from(id: NoteId) -> Self {
        id.0
    }
}

/// One dated note on a message: Markdown written by the analyst, kept on this computer.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
pub struct Note {
    pub id: NoteId,
    /// RFC 3339, set by the core when the note is added.
    pub created: String,
    pub text: String,
}

/// Mail provider of a connected account (concept: Mail sources).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum Provider {
    Gmail,
    Microsoft,
}

/// Identifier of a connected mail account (a UUID). Validated on deserialisation.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, Type)]
#[serde(try_from = "String", into = "String")]
#[specta(transparent)]
pub struct AccountId(String);

impl TryFrom<String> for AccountId {
    type Error = &'static str;

    fn try_from(value: String) -> Result<Self, Self::Error> {
        if is_uuid(&value) { Ok(Self(value)) } else { Err("invalid account id") }
    }
}

impl From<AccountId> for String {
    fn from(id: AccountId) -> Self {
        id.0
    }
}

/// Lower-case hyphenated UUID shape (36 characters).
fn is_uuid(value: &str) -> bool {
    value.len() == 36 && value.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f' | b'-'))
}

/// Result of one authentication check.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum AuthStatus {
    Pass,
    Fail,
    Softfail,
    Neutral,
    None,
    Temperror,
    Permerror,
}

/// SPF, DKIM, DMARC and ARC results, computed once at import and never silently recomputed.
#[derive(Debug, Clone, Serialize, Type)]
pub struct AuthResults {
    pub spf: AuthStatus,
    pub dkim: AuthStatus,
    pub dmarc: AuthStatus,
    pub arc: AuthStatus,
    /// RFC 3339 time of the check.
    pub checked_at: String,
}

/// What a reputation entry describes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum ReputationKind {
    FileHash,
    Domain,
    Url,
}

/// One VirusTotal answer (cached for 24 h).
#[derive(Debug, Clone, Serialize, Type)]
pub struct ReputationEntry {
    pub indicator: String,
    pub kind: ReputationKind,
    pub malicious: u32,
    pub suspicious: u32,
    pub harmless: u32,
    /// RFC 3339 time of the lookup.
    pub checked_at: String,
}

/// The analyst's own verdict, independent of the automatic one.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum UserVerdict {
    Phishing,
    Spam,
    Legitimate,
}

/// Label colour. A closed set keeps the UI free of arbitrary CSS values.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum LabelColor {
    Red,
    Orange,
    Yellow,
    Green,
    Blue,
    Purple,
    Gray,
}

/// A user label on a message.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct Label {
    pub name: String,
    pub color: LabelColor,
}

impl Label {
    /// Name is 1 to [`MAX_NAME_CHARS`] characters without control characters.
    pub(crate) fn is_valid(&self) -> bool {
        is_clean_name(&self.name)
    }
}

/// True for a non-empty name of at most [`MAX_NAME_CHARS`] characters without control characters.
pub(crate) fn is_clean_name(name: &str) -> bool {
    let len = name.chars().count();
    (1..=MAX_NAME_CHARS).contains(&len) && !name.chars().any(char::is_control)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn attachment_id_accepts_uuid() {
        assert!(AttachmentId::try_from("123e4567-e89b-12d3-a456-426614174000".to_owned()).is_ok());
    }

    #[test]
    fn attachment_id_rejects_everything_else() {
        for bad in ["", "abc", "../../etc/passwd", &"A".repeat(36), &"a".repeat(37)] {
            assert!(AttachmentId::try_from(bad.to_owned()).is_err(), "{bad}");
        }
    }

    #[test]
    fn note_id_accepts_uuid_only() {
        assert!(NoteId::try_from("123e4567-e89b-12d3-a456-426614174000".to_owned()).is_ok());
        assert!(NoteId::try_from("../x".to_owned()).is_err());
        assert!(NoteId::try_from(String::new()).is_err());
    }

    #[test]
    fn account_id_accepts_uuid_only() {
        assert!(AccountId::try_from("123e4567-e89b-12d3-a456-426614174000".to_owned()).is_ok());
        assert!(AccountId::try_from("../x".to_owned()).is_err());
    }

    #[test]
    fn names_are_bounded_and_clean() {
        assert!(is_clean_name("Invoice"));
        assert!(!is_clean_name(""));
        assert!(!is_clean_name(&"x".repeat(MAX_NAME_CHARS + 1)));
        assert!(!is_clean_name("a\nb"));
    }
}
