//! Encrypted local storage. **Trust zone: app core.**
//!
//! SQLCipher-encrypted SQLite with a random 256-bit key from the OS keychain, `secure_delete`
//! on, migrations in Rust. Raw messages, reports (with revisions) and caches live here.
#![forbid(unsafe_code)]

pub mod retention;

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum StoreError {
    #[error("store is locked")]
    Locked,
    #[error("not implemented yet: {0}")]
    NotImplemented(&'static str),
}

/// Handle to the encrypted database (placeholder).
#[derive(Debug)]
pub struct Store {
    _private: (),
}

impl Store {
    /// Opens the database with a key fetched from the keychain by the caller.
    ///
    /// # Errors
    /// Currently always [`StoreError::NotImplemented`].
    pub fn open(_key: &[u8; 32]) -> Result<Self, StoreError> {
        Err(StoreError::NotImplemented("store::open"))
    }
}
