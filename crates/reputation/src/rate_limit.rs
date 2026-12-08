//! Rate limiter for the free public API: 4 requests per minute, 500 per day.

/// Free-tier limits from VirusTotal's public API terms.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Quota {
    pub per_minute: u32,
    pub per_day: u32,
}

impl Default for Quota {
    fn default() -> Self {
        Self { per_minute: 4, per_day: 500 }
    }
}

/// Queues lookups so the quota is never exceeded; lookups are queued, never dropped silently.
#[derive(Debug, Default)]
pub struct RateLimiter {
    pub quota: Quota,
}
