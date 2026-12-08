//! OS keychain access (Keychain, Credential Manager, Secret Service). **Trust zone: app core.**
//!
//! Secrets are written here and read only by the core; they are never sent to the UI, never
//! logged and never stored in files or environment variables.
#![forbid(unsafe_code)]

use std::fmt;

/// Names of all secrets the app stores. Closed set: no free-form keys.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SecretId {
    DatabaseKey,
    VirusTotalApiKey,
    SiemToken,
    SiemClientCert,
    GmailRefreshToken,
    GraphRefreshToken,
}

/// A secret value whose `Debug` output is redacted.
pub struct Secret(Vec<u8>);

impl Secret {
    #[must_use]
    pub fn new(bytes: Vec<u8>) -> Self {
        Self(bytes)
    }

    #[must_use]
    pub fn expose(&self) -> &[u8] {
        &self.0
    }
}

impl fmt::Debug for Secret {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("Secret([REDACTED])")
    }
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum SecretError {
    #[error("secret not found")]
    NotFound,
    #[error("not implemented yet: {0}")]
    NotImplemented(&'static str),
}

/// Keychain abstraction; the real implementation wraps the `keyring` crate.
pub trait SecretStore {
    /// # Errors
    /// Returns [`SecretError`] when the keychain is unavailable or the entry is missing.
    fn get(&self, id: SecretId) -> Result<Secret, SecretError>;
    /// # Errors
    /// Returns [`SecretError`] when the keychain is unavailable.
    fn set(&self, id: SecretId, value: Secret) -> Result<(), SecretError>;
    /// # Errors
    /// Returns [`SecretError`] when the keychain is unavailable.
    fn delete(&self, id: SecretId) -> Result<(), SecretError>;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn debug_output_is_redacted() {
        let s = Secret::new(b"hunter2".to_vec());
        assert_eq!(format!("{s:?}"), "Secret([REDACTED])");
    }
}
