//! Typed events from the core to the UI.

use serde::{Deserialize, Serialize};
use specta::Type;
use tauri_specta::{Event, Events, collect_events};

use crate::commands::messages::MessageId;

/// Emitted when an analysis (or re-analysis) has finished and the report is stored.
#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct AnalysisDone {
    pub id: MessageId,
}

pub(crate) fn collect() -> Events {
    collect_events![AnalysisDone]
}
