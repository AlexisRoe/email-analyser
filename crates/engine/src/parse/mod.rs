//! MIME parsing with hard limits (headers, `Received` chain, MIME tree).
//! Planned: wrap `mail-parser` and enforce [`crate::Limits`] on depth, parts and header size.

use crate::{EngineError, Limits};

/// Parsed view of a message (placeholder).
#[derive(Debug, Default)]
pub struct Message {
    _private: (),
}

/// Parses raw bytes into a [`Message`].
///
/// # Errors
/// Currently always [`EngineError::NotImplemented`].
pub fn message(_bytes: &[u8], _limits: &Limits) -> Result<Message, EngineError> {
    Err(EngineError::NotImplemented("parse::message"))
}
