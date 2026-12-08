use serde::Serialize;
use specta::Type;

/// Error returned to the UI. Deliberately coarse: it never carries paths, message content,
/// tokens or internal error strings that could leak data into the untrusted zone.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type, thiserror::Error)]
#[serde(tag = "kind", content = "detail", rename_all = "snake_case")]
pub enum AppError {
    #[error("invalid input")]
    InvalidInput,
    #[error("not found")]
    NotFound,
    #[error("store is locked")]
    Locked,
    #[error("analysis failed")]
    AnalysisFailed,
    #[error("not implemented yet: {0}")]
    NotImplemented(String),
}
