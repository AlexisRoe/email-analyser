//! Report types. These are the contract with the UI (via `tauri-specta`) and the source of
//! SIEM events. Change them deliberately: the generated TypeScript bindings follow.

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::document::ParsedDocument;

/// Overall verdict for a message.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum Verdict {
    Unknown,
    Clean,
    Suspicious,
    Phishing,
    Malicious,
}

/// Severity of a single finding, as the UI colours it: red, yellow, green.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum Severity {
    /// Likely malicious or deceptive.
    Risk,
    /// Unusual; worth a look.
    Caution,
    /// Checked and fine (e.g. authentication passed).
    Verified,
}

/// Which kind of indicator an [`Anchor`] points into.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum IocKind {
    Link,
    Domain,
    Ip,
    Image,
}

/// Where in the message a finding applies; the UI uses it for highlight badges and "Open in ...".
/// Indices refer to the lists in [`ParsedDocument`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Anchor {
    /// A marker in the sanitised body (`data-ea-anchor="<n>"`).
    Body { marker: u32 },
    /// `ParsedDocument::headers[index]`.
    Header { index: u32 },
    /// `ParsedDocument::attachments[index]`.
    Attachment { index: u32 },
    /// One entry of `ParsedDocument::ioc`.
    Ioc { ioc: IocKind, index: u32 },
}

/// One observation with its evidence. `code` is a stable identifier (e.g. `link.text_mismatch`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct Finding {
    pub code: String,
    pub severity: Severity,
    /// One line for the "What stands out" list.
    pub summary: String,
    /// "Why it matters", plain language.
    pub why: String,
    /// Evidence, in reading order. May be empty.
    pub anchors: Vec<Anchor>,
}

/// Result of [`crate::analyse`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct Report {
    pub engine_version: String,
    pub rules_version: u32,
    pub verdict: Verdict,
    pub findings: Vec<Finding>,
    pub document: ParsedDocument,
}

impl Report {
    pub(crate) fn stub() -> Self {
        Self {
            engine_version: crate::ENGINE_VERSION.to_owned(),
            rules_version: crate::RULES_VERSION,
            verdict: Verdict::Unknown,
            findings: Vec::new(),
            document: ParsedDocument::empty(),
        }
    }
}
