//! OAuth 2.0 authorisation code flow with PKCE in the system browser (loopback redirect on
//! desktop, `ASWebAuthenticationSession` on iPadOS). Refresh tokens go straight to the keychain.

use crate::{Provider, SourceError};

/// Starts the sign-in flow for a provider.
///
/// # Errors
/// Currently always [`SourceError::NotImplemented`].
pub fn sign_in(_provider: Provider, _client_id: &str) -> Result<(), SourceError> {
    Err(SourceError::NotImplemented("oauth::sign_in"))
}
