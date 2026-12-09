//! Email analysis engine.
//!
//! **Trust zone: sandboxed.** Everything passed in here is attacker-controlled. The crate is
//! pure: it receives bytes and returns a typed [`Report`]. It must never open files, sockets,
//! the keychain or spawn threads; this is enforced by its dependency list (see `deny.toml` and
//! `scripts/check-engine-deps.sh`), not by convention.
//!
//! The app core calls [`analyse`] on a worker thread inside `catch_unwind` with a watchdog
//! timeout, so a bug here cannot take the app down.
#![forbid(unsafe_code)]

pub mod attachments;
pub mod document;
pub mod links;
pub mod parse;
mod report;
pub mod sanitize;

pub use document::{
    Attachment, BodyInfo, DomainIoc, DomainSource, Header, ImageIoc, ImageType, Iocs, IpIoc,
    IpSource, IpType, LinkIoc, LinkKind, ParsedDocument, ReceivedHop,
};
pub use report::{Anchor, Finding, IocKind, Report, Severity, Verdict};

/// Version of the analysis code; stored with every report so outdated reports can be re-analysed.
pub const ENGINE_VERSION: &str = env!("CARGO_PKG_VERSION");
/// Version of the bundled YARA rules in `rules/`. Bump whenever a rule changes.
pub const RULES_VERSION: u32 = 0;

/// Hard resource limits applied to every message.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Limits {
    /// Maximum size of the raw message in bytes.
    pub max_bytes: usize,
    /// Maximum MIME nesting depth.
    pub max_depth: usize,
    /// Maximum number of MIME parts.
    pub max_parts: usize,
    /// Maximum size of all headers in bytes.
    pub max_header_bytes: usize,
}

impl Default for Limits {
    fn default() -> Self {
        Self {
            max_bytes: 50 * 1024 * 1024,
            max_depth: 16,
            max_parts: 512,
            max_header_bytes: 256 * 1024,
        }
    }
}

/// Errors returned by the engine. Never contains message content.
#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum EngineError {
    #[error("message is empty")]
    Empty,
    #[error("message exceeds the size limit ({size} > {limit} bytes)")]
    TooLarge { size: usize, limit: usize },
    #[error("not implemented yet: {0}")]
    NotImplemented(&'static str),
}

/// Analyses one raw RFC 822 message. The only public entry point of the engine.
///
/// # Errors
/// Returns [`EngineError`] when the input violates [`Limits`] or cannot be analysed.
pub fn analyse(bytes: &[u8], limits: &Limits) -> Result<Report, EngineError> {
    if bytes.is_empty() {
        return Err(EngineError::Empty);
    }
    if bytes.len() > limits.max_bytes {
        return Err(EngineError::TooLarge { size: bytes.len(), limit: limits.max_bytes });
    }

    // Pipeline (stubs): parse -> sanitize -> links -> attachments -> report.
    let _message = parse::message(bytes, limits);

    Ok(Report::stub())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_empty_input() {
        assert_eq!(analyse(b"", &Limits::default()), Err(EngineError::Empty));
    }

    #[test]
    fn rejects_oversized_input() {
        let limits = Limits { max_bytes: 4, ..Limits::default() };
        assert_eq!(analyse(b"12345", &limits), Err(EngineError::TooLarge { size: 5, limit: 4 }));
    }

    #[test]
    fn accepts_input_at_the_limit() {
        let limits = Limits { max_bytes: 4, ..Limits::default() };
        assert!(analyse(b"1234", &limits).is_ok());
    }
}
