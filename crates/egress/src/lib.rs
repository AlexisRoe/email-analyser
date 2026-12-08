//! The single network egress point. **Trust zone: app core.**
//!
//! Every outbound connection (mail APIs, OAuth, DoH, VirusTotal, SIEM) must go through a client
//! built here, which only connects to hosts on the allowlist, over TLS (rustls, TLS 1.2+).
#![forbid(unsafe_code)]

use std::collections::BTreeSet;

/// Hosts the app may contact. Integration hosts are added only when the user enables them.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Allowlist {
    hosts: BTreeSet<String>,
}

impl Allowlist {
    /// Adds an exact host name (no wildcards).
    pub fn allow(&mut self, host: &str) {
        self.hosts.insert(host.to_ascii_lowercase());
    }

    /// Returns whether the exact host is allowed. Subdomains are not implicitly allowed.
    #[must_use]
    pub fn is_allowed(&self, host: &str) -> bool {
        self.hosts.contains(&host.to_ascii_lowercase())
    }
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum EgressError {
    #[error("host not on the allowlist")]
    HostNotAllowed,
    #[error("not implemented yet: {0}")]
    NotImplemented(&'static str),
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_allowlist_denies_everything() {
        assert!(!Allowlist::default().is_allowed("www.virustotal.com"));
    }

    #[test]
    fn exact_match_only() {
        let mut a = Allowlist::default();
        a.allow("www.virustotal.com");
        assert!(a.is_allowed("WWW.VirusTotal.com"));
        assert!(!a.is_allowed("evil.www.virustotal.com"));
        assert!(!a.is_allowed("virustotal.com"));
    }
}
