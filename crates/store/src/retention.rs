//! Retention (GDPR storage limitation). Defaults are privacy-friendly; every value is a user
//! setting under Settings → Privacy. `sweep()` runs at start-up and hourly.

use std::time::Duration;

const HOUR: u64 = 60 * 60;
const DAY: u64 = 24 * HOUR;

/// A retention period that may also be "keep forever".
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Retention {
    For(Duration),
    Keep,
}

/// Retention settings with their defaults from the concept's privacy table.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Settings {
    pub raw_email: Retention,
    pub reports: Retention,
    pub sanitised_body_cache: Duration,
    pub virustotal_cache: Duration,
    pub siem_queue: Duration,
    pub app_logs: Duration,
    pub auto_lock: Duration,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            raw_email: Retention::For(Duration::from_secs(30 * DAY)),
            reports: Retention::For(Duration::from_secs(180 * DAY)),
            sanitised_body_cache: Duration::from_secs(7 * DAY),
            virustotal_cache: Duration::from_secs(DAY),
            siem_queue: Duration::from_secs(7 * DAY),
            app_logs: Duration::from_secs(14 * DAY),
            auto_lock: Duration::from_mins(15),
        }
    }
}

/// Deletes expired data. Logs counts only, never content.
///
/// # Errors
/// Currently always [`crate::StoreError::NotImplemented`].
pub fn sweep(_settings: &Settings) -> Result<(), crate::StoreError> {
    Err(crate::StoreError::NotImplemented("retention::sweep"))
}
