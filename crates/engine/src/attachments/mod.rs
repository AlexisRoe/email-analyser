//! Attachment inspection: magic-byte type sniffing, extension spoofing, SHA-256 hashing and
//! YARA-X rules. Attachments are never opened, rendered or executed.

use crate::EngineError;

/// Result of inspecting one attachment (placeholder).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Inspection {
    pub sha256_hex: String,
}

/// Inspects one attachment's bytes.
///
/// # Errors
/// Currently always [`EngineError::NotImplemented`].
pub fn inspect(_name: &str, _bytes: &[u8]) -> Result<Inspection, EngineError> {
    Err(EngineError::NotImplemented("attachments::inspect"))
}
