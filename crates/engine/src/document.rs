//! Parsed document (schema 1): what the engine extracted from one message. Mirrors the
//! "Parsed document" section of `concept/data-storage.md`. Absent values are `None`.
//! Sizes are `u32` (messages are capped at 50 MB) because TypeScript has no 64-bit integers.

use serde::{Deserialize, Serialize};
use specta::Type;

/// Schema version of [`ParsedDocument`].
pub const DOCUMENT_SCHEMA: u32 = 1;

/// One header field, in original order (duplicates kept).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct Header {
    pub name: String,
    pub value: String,
    /// Base64 of the raw bytes when the value was not valid text.
    pub raw_b64: Option<String>,
}

/// One `Received` hop. Hop 0 is closest to the recipient.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct ReceivedHop {
    pub hop: u32,
    pub from: Option<String>,
    pub by: Option<String>,
    pub via: Option<String>,
    pub with: Option<String>,
    pub id: Option<String>,
    #[serde(rename = "for")]
    pub for_: Option<String>,
    pub envelope_from: Option<String>,
    pub envelope_sender: Option<String>,
    pub date: Option<String>,
    pub date_utc: Option<String>,
    pub delay_s: Option<u32>,
}

/// Attachment metadata. `id` equals the `blob.id` of the stored bytes.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct Attachment {
    pub id: String,
    pub sha256: String,
    pub size: u32,
    /// As sent; untrusted, never joined into a path.
    pub filename: Option<String>,
    /// Basename for the save dialog, `None` if nothing usable.
    pub safe_filename: Option<String>,
    /// From magic bytes; a mismatch with `content_type` is a finding.
    pub detected_type: Option<String>,
    pub content_type: Option<String>,
    pub content_transfer_encoding: Option<String>,
    pub content_disposition: Option<String>,
    pub content_id: Option<String>,
    pub charset: Option<String>,
    pub binary: bool,
}

/// Which body parts exist.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct BodyInfo {
    pub has_plain: bool,
    pub has_html: bool,
    pub charset_plain: Option<String>,
    pub charset_html: Option<String>,
}

/// Where a link was found.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum LinkKind {
    Anchor,
    Form,
    Image,
    Other,
}

/// A link target and the text the reader sees.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct LinkIoc {
    pub href: String,
    pub text: String,
    pub kind: LinkKind,
    pub registered_domain: Option<String>,
}

/// Where a domain was seen.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum DomainSource {
    Link,
    Header,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct DomainIoc {
    pub domain: String,
    pub registered_domain: String,
    pub punycode: bool,
    pub sources: Vec<DomainSource>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum IpType {
    Ipv4,
    Ipv6,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum IpSource {
    Received,
    Body,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct IpIoc {
    pub value: String,
    #[serde(rename = "type")]
    pub ip_type: IpType,
    pub source: IpSource,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum ImageType {
    Remote,
    Cid,
    Data,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct ImageIoc {
    pub src: String,
    #[serde(rename = "type")]
    pub image_type: ImageType,
    pub file_type: Option<String>,
    pub content_id: Option<String>,
}

/// Indicators of compromise. Hrefs and addresses are raw data; the UI defangs them for display.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct Iocs {
    pub links: Vec<LinkIoc>,
    pub domains: Vec<DomainIoc>,
    pub ips: Vec<IpIoc>,
    pub images: Vec<ImageIoc>,
}

/// Everything extracted from a message, stored as JSON in `parsed_document.doc`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct ParsedDocument {
    pub schema: u32,
    pub headers: Vec<Header>,
    pub received: Vec<ReceivedHop>,
    pub attachments: Vec<Attachment>,
    pub body: BodyInfo,
    pub ioc: Iocs,
}

impl ParsedDocument {
    pub(crate) fn empty() -> Self {
        Self {
            schema: DOCUMENT_SCHEMA,
            headers: Vec::new(),
            received: Vec::new(),
            attachments: Vec::new(),
            body: BodyInfo {
                has_plain: false,
                has_html: false,
                charset_plain: None,
                charset_html: None,
            },
            ioc: Iocs::default(),
        }
    }
}
