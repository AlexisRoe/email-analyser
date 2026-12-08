//! Optional SIEM export (off by default). **Trust zone: app core**, network only via `egress`.
//!
//! Personal data is excluded by default: sender/recipient addresses and subject are omitted
//! (or pseudonymised with a local HMAC key if the user opts in). Bodies, attachments and full
//! URLs are never exported.
#![forbid(unsafe_code)]

use serde::Serialize;

/// Export target.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Target {
    /// NDJSON files in a user-chosen folder, rotated daily.
    File,
    /// RFC 5425 syslog over TLS 1.2+.
    SyslogTls,
    /// HTTPS POST batches (Splunk HEC, Elastic, webhook).
    Https,
}

/// How addresses and subject are handled.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum PersonalData {
    #[default]
    Excluded,
    Pseudonymised,
    Plain,
}

/// One analysis event with Elastic Common Schema field names (placeholder subset).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Event {
    #[serde(rename = "event.kind")]
    pub kind: &'static str,
    #[serde(rename = "event.outcome")]
    pub verdict: String,
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum SiemError {
    #[error("not implemented yet: {0}")]
    NotImplemented(&'static str),
}

/// Queues an event in the encrypted on-disk queue.
///
/// # Errors
/// Currently always [`SiemError::NotImplemented`].
pub fn enqueue(_event: Event) -> Result<(), SiemError> {
    Err(SiemError::NotImplemented("siem::enqueue"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn personal_data_is_excluded_by_default() {
        assert_eq!(PersonalData::default(), PersonalData::Excluded);
    }
}
