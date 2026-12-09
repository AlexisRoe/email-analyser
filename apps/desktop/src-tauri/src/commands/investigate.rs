//! Investigation helpers: headers, hex view, reputation checks, export. The UI sends ids and
//! indices only, never URLs, paths or bytes; the core resolves them from the stored message.

use serde::{Deserialize, Serialize};
use specta::Type;

use super::messages::MessageId;
use crate::AppError;
use crate::model::{AttachmentId, ReputationEntry};

/// One row of the "All headers" table with the checks the core ran on it.
#[derive(Debug, Clone, Serialize, Type)]
pub struct HeaderRow {
    pub name: String,
    pub value: String,
    /// Tracked group name (e.g. "Authentication"), `None` if not in any group.
    pub group: Option<String>,
    /// Short reason when the header is flagged (e.g. "Reply-To is another domain").
    pub flag: Option<String>,
}

/// What the hex view shows.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize, Type)]
#[serde(tag = "target", rename_all = "snake_case", deny_unknown_fields)]
pub enum HexTarget {
    RawEml,
    Attachment { id: AttachmentId },
}

/// Window into a blob, in rows of 16 bytes.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct HexRequest {
    pub id: MessageId,
    pub source: HexTarget,
    /// Index of the first row.
    pub first_row: u32,
    /// Number of rows, 1 to [`MAX_HEX_ROWS`].
    pub rows: u32,
}

/// Maximum rows per request (256 rows = 4 KiB).
pub const MAX_HEX_ROWS: u32 = 256;

/// A highlighted byte range inside a row (e.g. magic bytes).
#[derive(Debug, Clone, Serialize, Type)]
pub struct HexHighlight {
    /// First byte in the row, 0 to 15.
    pub start: u8,
    pub len: u8,
}

/// One preformatted row: the UI never holds raw bytes.
#[derive(Debug, Clone, Serialize, Type)]
pub struct HexRow {
    pub offset: u32,
    /// Up to 16 bytes as lower-case hex pairs separated by spaces.
    pub hex: String,
    /// Printable ASCII, `.` for everything else.
    pub ascii: String,
    pub highlights: Vec<HexHighlight>,
}

/// A window of the blob plus its total size.
#[derive(Debug, Clone, Serialize, Type)]
pub struct HexWindow {
    pub total_size: u32,
    pub rows: Vec<HexRow>,
}

/// Export format for a single report.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum ExportFormat {
    Json,
}

/// Returns all headers with group and flag.
#[tauri::command]
#[specta::specta]
pub async fn get_headers(id: MessageId) -> Result<Vec<HeaderRow>, AppError> {
    let _ = id;
    Err(AppError::NotImplemented("get_headers".into()))
}

/// Returns a preformatted window of the raw message or one attachment.
#[tauri::command]
#[specta::specta]
pub async fn get_hex(request: HexRequest) -> Result<HexWindow, AppError> {
    if request.rows == 0 || request.rows > MAX_HEX_ROWS {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("get_hex".into()))
}

/// Explicit "Check URL": looks up the link at `link_index` (query string stripped) on VirusTotal.
#[tauri::command]
#[specta::specta]
pub async fn check_url(id: MessageId, link_index: u32) -> Result<ReputationEntry, AppError> {
    let _ = (id, link_index);
    Err(AppError::NotImplemented("check_url".into()))
}

/// Explicit upload of one attachment to VirusTotal.
#[tauri::command]
#[specta::specta]
pub async fn upload_attachment(
    id: MessageId,
    attachment: AttachmentId,
) -> Result<ReputationEntry, AppError> {
    let _ = (id, attachment);
    Err(AppError::NotImplemented("upload_attachment".into()))
}

/// Opens the save dialog in the core and writes the report. Nothing is returned to the UI.
#[tauri::command]
#[specta::specta]
pub async fn export_report(id: MessageId, format: ExportFormat) -> Result<(), AppError> {
    let _ = (id, format);
    Err(AppError::NotImplemented("export_report".into()))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn request(rows: u32) -> HexRequest {
        HexRequest {
            id: MessageId::try_from("a".repeat(64)).unwrap_or_else(|_| unreachable!()),
            source: HexTarget::RawEml,
            first_row: 0,
            rows,
        }
    }

    #[tokio::test]
    async fn hex_rows_are_bounded() {
        assert_eq!(get_hex(request(0)).await.err(), Some(AppError::InvalidInput));
        assert_eq!(get_hex(request(MAX_HEX_ROWS + 1)).await.err(), Some(AppError::InvalidInput));
        assert!(matches!(get_hex(request(MAX_HEX_ROWS)).await, Err(AppError::NotImplemented(_))));
    }
}
