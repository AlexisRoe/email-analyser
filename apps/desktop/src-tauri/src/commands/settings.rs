//! Settings. Secret fields are write-only: they are stored in the keychain and never returned.

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::AppError;
use crate::model::is_clean_name;

/// Maximum accepted length for an API key (VirusTotal keys are 64 hex characters).
const MAX_KEY_LEN: usize = 128;

/// Stores the user's VirusTotal API key in the OS keychain. Returns the last four characters
/// for display; the key itself never travels back to the UI.
#[tauri::command]
#[specta::specta]
pub async fn set_vt_key(key: String) -> Result<String, AppError> {
    let key = key.trim();
    if key.is_empty() || key.len() > MAX_KEY_LEN || !key.bytes().all(|b| b.is_ascii_alphanumeric())
    {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("set_vt_key".into()))
}

/// A named group of tracked header names ("edit the list in Settings").
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct HeaderGroup {
    pub name: String,
    pub headers: Vec<String>,
}

/// Retention per data class (concept/data-storage.md). Days, except the reputation cache (hours).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct RetentionSettings {
    pub raw_email_days: u32,
    pub reports_days: u32,
    pub sanitised_body_days: u32,
    pub reputation_cache_hours: u32,
    pub siem_queue_days: u32,
    pub logs_days: u32,
}

/// User-editable settings. Secrets and integration endpoints are not part of it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct Settings {
    pub retention: RetentionSettings,
    /// 0 disables auto-lock.
    pub auto_lock_minutes: u32,
    pub reputation_auto_hash: bool,
    pub reputation_auto_domain: bool,
    pub header_groups: Vec<HeaderGroup>,
}

const MAX_RETENTION_DAYS: u32 = 3650;
const MAX_RETENTION_HOURS: u32 = 24 * 365;
const MAX_AUTO_LOCK_MINUTES: u32 = 24 * 60;
const MAX_GROUPS: usize = 32;
const MAX_HEADERS_PER_GROUP: usize = 64;
const MAX_HEADER_NAME_LEN: usize = 128;

impl Settings {
    fn is_valid(&self) -> bool {
        let r = &self.retention;
        let days = [r.raw_email_days, r.reports_days, r.sanitised_body_days, r.siem_queue_days]
            .into_iter()
            .chain([r.logs_days]);
        days.into_iter().all(|d| (1..=MAX_RETENTION_DAYS).contains(&d))
            && (1..=MAX_RETENTION_HOURS).contains(&r.reputation_cache_hours)
            && self.auto_lock_minutes <= MAX_AUTO_LOCK_MINUTES
            && self.header_groups.len() <= MAX_GROUPS
            && self.header_groups.iter().all(|g| {
                is_clean_name(&g.name)
                    && g.headers.len() <= MAX_HEADERS_PER_GROUP
                    && g.headers.iter().all(|h| is_header_name(h))
            })
    }
}

/// RFC 5322 field name: printable ASCII without colon or space.
fn is_header_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= MAX_HEADER_NAME_LEN
        && name.bytes().all(|b| (0x21..=0x7e).contains(&b) && b != b':')
}

/// Returns the current settings (defaults until stored).
#[tauri::command]
#[specta::specta]
pub async fn get_settings() -> Result<Settings, AppError> {
    Err(AppError::NotImplemented("get_settings".into()))
}

/// Replaces the settings after validating every value.
#[tauri::command]
#[specta::specta]
pub async fn set_settings(settings: Settings) -> Result<(), AppError> {
    if !settings.is_valid() {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("set_settings".into()))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn valid() -> Settings {
        Settings {
            retention: RetentionSettings {
                raw_email_days: 30,
                reports_days: 180,
                sanitised_body_days: 7,
                reputation_cache_hours: 24,
                siem_queue_days: 7,
                logs_days: 14,
            },
            auto_lock_minutes: 15,
            reputation_auto_hash: true,
            reputation_auto_domain: true,
            header_groups: vec![HeaderGroup {
                name: "Authentication".into(),
                headers: vec!["Received-SPF".into(), "DKIM-Signature".into()],
            }],
        }
    }

    #[test]
    fn accepts_defaults() {
        assert!(valid().is_valid());
    }

    #[test]
    fn rejects_out_of_range_values() {
        let mut s = valid();
        s.retention.raw_email_days = 0;
        assert!(!s.is_valid());
        let mut s = valid();
        s.retention.reports_days = MAX_RETENTION_DAYS + 1;
        assert!(!s.is_valid());
        let mut s = valid();
        s.auto_lock_minutes = MAX_AUTO_LOCK_MINUTES + 1;
        assert!(!s.is_valid());
    }

    #[test]
    fn rejects_bad_header_groups() {
        let mut s = valid();
        s.header_groups[0].headers.push("Bad Header:".into());
        assert!(!s.is_valid());
        let mut s = valid();
        s.header_groups = vec![valid().header_groups[0].clone(); MAX_GROUPS + 1];
        assert!(!s.is_valid());
        let mut s = valid();
        s.header_groups[0].name = String::new();
        assert!(!s.is_valid());
    }

    #[tokio::test]
    async fn set_settings_validates_before_storing() {
        let mut s = valid();
        s.auto_lock_minutes = u32::MAX;
        assert_eq!(set_settings(s).await, Err(AppError::InvalidInput));
        assert!(matches!(set_settings(valid()).await, Err(AppError::NotImplemented(_))));
    }
}
