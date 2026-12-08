//! Offline `.eml` import.

use crate::SourceError;

/// Default maximum size of an imported file (matches `engine::Limits::default().max_bytes`).
pub const MAX_FILE_BYTES: u64 = 50 * 1024 * 1024;

/// Reads a file with a size cap, checking the size before reading.
///
/// # Errors
/// Currently always [`SourceError::NotImplemented`].
pub fn read_capped(_path: &std::path::Path, _limit: u64) -> Result<Vec<u8>, SourceError> {
    Err(SourceError::NotImplemented("eml::read_capped"))
}
