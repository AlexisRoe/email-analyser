//! Email authentication (DKIM, SPF, DMARC, ARC). **Trust zone: app core** — lives outside the
//! engine because it performs DNS lookups. Results are stored with a timestamp and never
//! re-computed automatically, since DKIM keys and DNS records change.
#![forbid(unsafe_code)]

/// Outcome of one authentication mechanism.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AuthResult {
    Pass,
    Fail,
    SoftFail,
    Neutral,
    None,
    TempError,
    PermError,
}

/// Combined results for one message (placeholder).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AuthReport {
    pub dkim: AuthResult,
    pub spf: AuthResult,
    pub dmarc: AuthResult,
    pub arc: AuthResult,
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum AuthError {
    #[error("not implemented yet: {0}")]
    NotImplemented(&'static str),
}

/// Verifies DKIM, SPF (best effort from the top `Received` header), DMARC and ARC.
///
/// # Errors
/// Currently always [`AuthError::NotImplemented`].
pub fn verify(_raw: &[u8]) -> Result<AuthReport, AuthError> {
    Err(AuthError::NotImplemented("auth_checks::verify"))
}
