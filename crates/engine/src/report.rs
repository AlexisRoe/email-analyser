//! Report types. These are the contract with the UI (via `tauri-specta`) and the source of
//! SIEM events. Change them deliberately: the generated TypeScript bindings follow.

use serde::{Deserialize, Serialize};
use specta::Type;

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

/// Severity of a single finding.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum Severity {
    Info,
    Low,
    Medium,
    High,
}

/// One observation with its evidence. `code` is a stable identifier (e.g. `link.text_mismatch`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct Finding {
    pub code: String,
    pub severity: Severity,
    pub summary: String,
}

/// Result of [`crate::analyse`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct Report {
    pub engine_version: String,
    pub rules_version: u32,
    pub verdict: Verdict,
    pub findings: Vec<Finding>,
}

impl Report {
    pub(crate) fn stub() -> Self {
        Self {
            engine_version: crate::ENGINE_VERSION.to_owned(),
            rules_version: crate::RULES_VERSION,
            verdict: Verdict::Unknown,
            findings: Vec::new(),
        }
    }
}
