//! Integrations: OAuth client IDs, VirusTotal key status, SIEM export. Secrets (VT key, SIEM
//! token) are write-only: stored in the keychain, only a last-four hint comes back.

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::AppError;
use crate::model::Provider;

/// Maximum length of an OAuth client ID (Google: ~75 chars, Microsoft: a 36-char GUID).
const MAX_CLIENT_ID_LEN: usize = 256;
/// Maximum length of a SIEM bearer token.
const MAX_TOKEN_LEN: usize = 4096;
/// Maximum length of a syslog host name (RFC 1035).
const MAX_HOST_LEN: usize = 253;
/// Maximum length of an HTTPS collector URL.
const MAX_URL_LEN: usize = 2048;

/// Where SIEM events go (concept: SIEM export).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(tag = "kind", rename_all = "snake_case", deny_unknown_fields)]
pub enum SiemTarget {
    /// NDJSON files in a folder the core asks for with its own dialog.
    File,
    /// RFC 5425 syslog over TLS.
    Syslog { host: String, port: u16 },
    /// HTTPS POST batches (Splunk HEC, Elastic, webhook); bearer token in the keychain.
    Https { url: String },
}

/// Event format. CEF only over syslog.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum SiemFormat {
    EcsJson,
    Cef,
}

/// How sender/recipient addresses and the subject are exported.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum PersonalData {
    Excluded,
    /// HMAC-SHA256 with a local key.
    Pseudonymised,
    Plain,
}

/// Optional field groups of a SIEM event. Verdict, score, findings and auth results are always
/// included; bodies, attachments and full URLs never.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct SiemFields {
    /// Attachment hashes and link domains.
    pub indicators: bool,
    pub sender_domain_and_date: bool,
    pub personal_data: PersonalData,
}

/// SIEM export settings. Off and privacy-friendly by default.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct SiemSettings {
    pub enabled: bool,
    pub target: SiemTarget,
    pub format: SiemFormat,
    pub fields: SiemFields,
    /// Also send an event after each re-analysis.
    pub on_reanalysis: bool,
}

impl SiemSettings {
    fn is_valid(&self) -> bool {
        let target = match &self.target {
            SiemTarget::File => true,
            SiemTarget::Syslog { host, port } => *port != 0 && is_host(host),
            SiemTarget::Https { url } => is_https_url(url),
        };
        let cef_only_syslog =
            self.format != SiemFormat::Cef || matches!(self.target, SiemTarget::Syslog { .. });
        target && cef_only_syslog
    }
}

/// DNS name or IPv4 literal: letters, digits, `-`, `.`; no scheme, port or path.
fn is_host(host: &str) -> bool {
    !host.is_empty()
        && host.len() <= MAX_HOST_LEN
        && host.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'.')
        && !host.starts_with(['-', '.'])
}

/// `https://` URL of printable ASCII with a host and no user-info.
fn is_https_url(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else {
        return false;
    };
    let authority = rest.split(['/', '?', '#']).next().unwrap_or_default();
    url.len() <= MAX_URL_LEN
        && url.bytes().all(|b| b.is_ascii_graphic())
        && !authority.is_empty()
        && !authority.contains('@')
}

/// What the Integrations settings show. No secrets: only whether they are set.
#[derive(Debug, Clone, Serialize, Type)]
pub struct IntegrationStatus {
    /// Last four characters of the stored VirusTotal key, `None` if no key.
    pub vt_key_hint: Option<String>,
    pub gmail_client_id: Option<String>,
    pub microsoft_client_id: Option<String>,
    pub siem: SiemSettings,
    /// Last four characters of the stored SIEM bearer token, `None` if none.
    pub siem_token_hint: Option<String>,
}

/// Returns the integration settings and which secrets are stored (hints only).
#[tauri::command]
#[specta::specta]
pub async fn get_integrations() -> Result<IntegrationStatus, AppError> {
    Err(AppError::NotImplemented("get_integrations".into()))
}

/// Removes the VirusTotal key from the keychain; lookups stop.
#[tauri::command]
#[specta::specta]
pub async fn clear_vt_key() -> Result<(), AppError> {
    Err(AppError::NotImplemented("clear_vt_key".into()))
}

/// Client ID chars: letters, digits, `.`, `-`, `_`.
fn is_client_id(id: &str) -> bool {
    id.len() <= MAX_CLIENT_ID_LEN
        && id.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b, b'.' | b'-' | b'_'))
}

/// Sets the user's own OAuth client ID for a provider; an empty string removes it.
#[tauri::command]
#[specta::specta]
pub async fn set_oauth_client_id(provider: Provider, client_id: String) -> Result<(), AppError> {
    let _ = provider;
    if !is_client_id(client_id.trim()) {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("set_oauth_client_id".into()))
}

/// Replaces the SIEM export settings after validating the target.
#[tauri::command]
#[specta::specta]
pub async fn set_siem_settings(siem: SiemSettings) -> Result<(), AppError> {
    if !siem.is_valid() {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("set_siem_settings".into()))
}

/// Stores the HTTPS bearer token in the keychain; returns its last four characters.
#[tauri::command]
#[specta::specta]
pub async fn set_siem_token(token: String) -> Result<String, AppError> {
    let token = token.trim();
    if token.is_empty()
        || token.len() > MAX_TOKEN_LEN
        || !token.bytes().all(|b| b.is_ascii_graphic())
    {
        return Err(AppError::InvalidInput);
    }
    Err(AppError::NotImplemented("set_siem_token".into()))
}

/// Sends one synthetic test event to the configured target.
#[tauri::command]
#[specta::specta]
pub async fn test_siem() -> Result<(), AppError> {
    Err(AppError::NotImplemented("test_siem".into()))
}

/// Returns the exact JSON of the next event (synthetic values) with the current privacy options.
#[tauri::command]
#[specta::specta]
pub async fn preview_siem_event() -> Result<String, AppError> {
    Err(AppError::NotImplemented("preview_siem_event".into()))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn siem(target: SiemTarget, format: SiemFormat) -> SiemSettings {
        SiemSettings {
            enabled: true,
            target,
            format,
            fields: SiemFields {
                indicators: true,
                sender_domain_and_date: true,
                personal_data: PersonalData::Excluded,
            },
            on_reanalysis: false,
        }
    }

    fn https(url: &str) -> SiemTarget {
        SiemTarget::Https { url: url.into() }
    }

    #[test]
    fn siem_targets() {
        assert!(siem(SiemTarget::File, SiemFormat::EcsJson).is_valid());
        let syslog = SiemTarget::Syslog { host: "siem.example.org".into(), port: 6514 };
        assert!(siem(syslog.clone(), SiemFormat::Cef).is_valid());
        assert!(siem(https("https://siem.example.org/hec"), SiemFormat::EcsJson).is_valid());
    }

    #[test]
    fn siem_rejects_bad_targets() {
        for url in [
            "",
            "http://siem.example.org",
            "https://",
            "https://user@siem.example.org",
            "https://a b",
            &format!("https://{}", "a".repeat(MAX_URL_LEN)),
        ] {
            assert!(!siem(https(url), SiemFormat::EcsJson).is_valid(), "{url}");
        }
        for host in ["", "-x", "a/b", "a:1", &"a".repeat(MAX_HOST_LEN + 1)] {
            let t = SiemTarget::Syslog { host: host.into(), port: 6514 };
            assert!(!siem(t, SiemFormat::EcsJson).is_valid(), "{host}");
        }
        let port0 = SiemTarget::Syslog { host: "a".into(), port: 0 };
        assert!(!siem(port0, SiemFormat::EcsJson).is_valid());
        assert!(!siem(SiemTarget::File, SiemFormat::Cef).is_valid());
    }

    #[test]
    fn client_ids() {
        assert!(is_client_id("123-abc.apps.googleusercontent.com"));
        assert!(is_client_id("123e4567-e89b-12d3-a456-426614174000"));
        assert!(is_client_id(""));
        assert!(!is_client_id("a b"));
        assert!(!is_client_id(&"a".repeat(MAX_CLIENT_ID_LEN + 1)));
    }

    #[tokio::test]
    async fn commands_validate_before_storing() {
        assert_eq!(set_siem_token(String::new()).await, Err(AppError::InvalidInput));
        assert_eq!(set_siem_token("a\nb".into()).await, Err(AppError::InvalidInput));
        assert!(matches!(set_siem_token("tok".into()).await, Err(AppError::NotImplemented(_))));
        assert_eq!(
            set_oauth_client_id(Provider::Gmail, "a/b".into()).await,
            Err(AppError::InvalidInput)
        );
        assert_eq!(
            set_siem_settings(siem(SiemTarget::File, SiemFormat::Cef)).await,
            Err(AppError::InvalidInput)
        );
    }
}
