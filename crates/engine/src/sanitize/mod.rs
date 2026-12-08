//! HTML sanitising with an allowlist (`ammonia`) and HTML-to-text conversion.
//! Remote images, scripts, forms, event handlers and `javascript:` URLs are always removed;
//! links are rewritten to inert markers before the HTML reaches the UI.

use crate::EngineError;

/// Rendering policy for sanitised HTML.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum Policy {
    /// Remote content blocked (default).
    #[default]
    Strict,
}

/// Returns sanitised HTML that is safe to show in the sandboxed iframe.
///
/// # Errors
/// Currently always [`EngineError::NotImplemented`].
pub fn html(_html: &str, _policy: Policy) -> Result<String, EngineError> {
    Err(EngineError::NotImplemented("sanitize::html"))
}
