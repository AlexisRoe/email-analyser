//! VirusTotal API v3 lookups with the user's personal key. **Trust zone: app core.**
//!
//! Privacy rules (see the concept doc and `docs/privacy/`):
//! - Automatically (if a key is set and enabled): attachment SHA-256 and registered link domains.
//! - Only per user action: full URLs (query string and fragment stripped by default), file uploads.
//! - Nothing is sent until the user has entered a key.
#![forbid(unsafe_code)]

pub mod rate_limit;

/// An indicator that may be sent to VirusTotal. Full URLs and uploads are separate,
/// explicitly user-triggered calls and are deliberately not part of this enum.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum AutoIndicator {
    /// Lower-case hex SHA-256 of an attachment.
    FileSha256(String),
    /// Registered domain only (e.g. `example.com`), never a host with personal subdomains.
    RegisteredDomain(String),
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum ReputationError {
    #[error("no VirusTotal key configured")]
    NoKey,
    #[error("rate limit reached")]
    RateLimited,
    #[error("not implemented yet: {0}")]
    NotImplemented(&'static str),
}

/// Looks up indicators (cache first, then the API within the rate limit).
///
/// # Errors
/// Currently always [`ReputationError::NotImplemented`].
pub fn lookup(_indicators: &[AutoIndicator]) -> Result<(), ReputationError> {
    Err(ReputationError::NotImplemented("reputation::lookup"))
}
