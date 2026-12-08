//! Mail sources. **Trust zone: app core.** All sources produce raw RFC 822 bytes that enter the
//! import pipeline at the same point, so everything after it is source-independent.
//!
//! - `.eml` files: read with a size cap before any parsing.
//! - Gmail: `users.messages.get?format=raw`, scope `gmail.readonly` only.
//! - Microsoft Graph: `GET /me/messages/{id}/$value`, delegated `Mail.Read` + `offline_access`.
//!
//! No IMAP, no stored passwords, no write scopes. Tokens live in the keychain (`secrets` crate)
//! and are never returned to the UI.
#![forbid(unsafe_code)]

pub mod eml;
pub mod oauth;

/// Errors from mail sources. Never contains tokens or message content.
#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum SourceError {
    #[error("file exceeds the size limit ({size} > {limit} bytes)")]
    TooLarge { size: u64, limit: u64 },
    #[error("not implemented yet: {0}")]
    NotImplemented(&'static str),
}

/// A mail provider the user can connect.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Provider {
    Gmail,
    MicrosoftGraph,
}

impl Provider {
    /// The only OAuth scopes ever requested. Read-only by design.
    #[must_use]
    pub const fn scopes(self) -> &'static [&'static str] {
        match self {
            Self::Gmail => &["https://www.googleapis.com/auth/gmail.readonly"],
            Self::MicrosoftGraph => &["Mail.Read", "offline_access"],
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn scopes_are_read_only() {
        for p in [Provider::Gmail, Provider::MicrosoftGraph] {
            for s in p.scopes() {
                let lower = s.to_ascii_lowercase();
                assert!(
                    !lower.contains("write")
                        && !lower.contains("send")
                        && !lower.contains("modify")
                );
            }
        }
    }
}
