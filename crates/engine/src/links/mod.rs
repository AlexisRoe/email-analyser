//! URL extraction, text/target mismatch, punycode and mixed-script look-alike detection, and
//! the registered domain used for reputation lookups.

use crate::EngineError;

/// A link found in a message (placeholder).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Link {
    pub text: String,
    pub target: String,
}

/// Extracts links from sanitised HTML or plain text.
///
/// # Errors
/// Currently always [`EngineError::NotImplemented`].
pub fn extract(_body: &str) -> Result<Vec<Link>, EngineError> {
    Err(EngineError::NotImplemented("links::extract"))
}
