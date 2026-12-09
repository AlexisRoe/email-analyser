import type { Attachment_Serialize, Finding, Iocs_Serialize } from "@/ipc/bindings";
import { base64Lines, buildEml, byteLength, headerRows, parsedHeaders } from "./helpers";
import type { DemoCase } from "./types";

const ATTACHMENT_ID = "6d0c1f0e-8a52-4c1e-9b7d-3f2a5e1c4b90";
const ATTACHMENT_NAME = "Payslip_Nov2026.pdf.html";
// Inert text: a real file of this kind would hold a fake login form.
// Padded past one hex page (4 KiB) so the demo shows paging.
const ATTACHMENT_CONTENT = `<html><body>Synthetic demo attachment. Not a real file.</body></html>\n${Array.from(
  { length: 160 },
  (_, i) => `<!-- inert padding line ${String(i).padStart(3, "0")} -->\n`,
).join("")}`;

const headers = headerRows([
  [
    "Authentication-Results",
    "mx.contoso.example; spf=fail smtp.mailfrom=c0ntoso-hr.test; dkim=pass header.d=c0ntoso-hr.test; dmarc=fail header.from=c0ntoso-hr.test",
    "Authentication",
    "SPF and DMARC failed",
  ],
  [
    "Received-SPF",
    "fail (mx.contoso.example: domain of c0ntoso-hr.test does not designate 203.0.113.45 as permitted sender)",
    "Authentication",
    "SPF fail",
  ],
  [
    "Received",
    "from mail.c0ntoso-hr.test (mail.c0ntoso-hr.test [203.0.113.45]) by mx.contoso.example with ESMTPS id 4f2a; Wed, 2 Dec 2026 08:14:09 +0000",
    "Routing",
  ],
  [
    "Received",
    "from relay2.mailbox-relay.test (relay2.mailbox-relay.test [198.51.100.7]) by mail.c0ntoso-hr.test with SMTP id 91bc; Wed, 2 Dec 2026 08:14:02 +0000",
    "Routing",
  ],
  [
    "Received",
    "from [2001:db8::25] (unknown) by relay2.mailbox-relay.test with HTTP; Wed, 2 Dec 2026 08:13:58 +0000",
    "Routing",
  ],
  [
    "DKIM-Signature",
    "v=1; a=rsa-sha256; d=c0ntoso-hr.test; s=default; h=from:to:subject:date; bh=ZGVtbw==; b=ZGVtby1zaWduYXR1cmU=",
    "Authentication",
  ],
  ["X-Originating-IP", "[203.0.113.45]", "Routing"],
  [
    "Return-Path",
    "<bounce@mailbox-relay.test>",
    "Identity",
    "Return-Path domain differs from From domain",
  ],
  [
    "From",
    "Contoso HR <hr@c0ntoso-hr.test>",
    "Identity",
    "Domain imitates contoso.example (zero instead of o)",
  ],
  [
    "Reply-To",
    "HR Support <hr-support@mailbox-relay.test>",
    "Identity",
    "Reply-To is another domain",
  ],
  ["To", "Alex Example <alex@contoso.example>", "Identity"],
  ["Subject", "Action required: your November payslip is ready"],
  ["Date", "Wed, 2 Dec 2026 08:13:55 +0000"],
  ["Message-ID", "<20261202081355.7f31@c0ntoso-hr.test>", "Identity"],
  ["MIME-Version", "1.0"],
  ["Content-Type", 'multipart/mixed; boundary="demo-boundary-1"'],
  ["X-Mailer", "MassSender 4.2", "Mail client"],
  ["X-Priority", "1 (Highest)", undefined, "High priority set on a routine HR message"],
  ["Importance", "high"],
  ["X-Spam-Status", "No, score=1.2", "Security scanners"],
  ["X-MS-Exchange-Organization-AuthAs", "Anonymous", "Security scanners", "Unauthenticated"],
  ["Content-Language", "en-US"],
  ["Thread-Topic", "Payslip"],
  // Appended so the finding anchors above keep their indexes.
  [
    "X-Forefront-Antispam-Report",
    "CIP:203.0.113.45;CTRY:;LANG:en;SCL:5;SRV:;IPV:NLI;SFV:SPM;H:mail.c0ntoso-hr.test;PTR:;CAT:PHSH;DIR:INB;",
    "Security scanners",
    "Phishing",
  ],
  ["X-Microsoft-Antispam", "BCL:0;", "Security scanners", "Not bulk"],
  ["X-MS-Exchange-Organization-SCL", "5", "Security scanners", "Spam"],
  ["Resent-From", "alex@contoso.example", "Reply & forward", "Forwarded"],
  ["Resent-To", "phishing-report@contoso.example", "Reply & forward", "Report mailbox"],
  ["Resent-Date", "Wed, 2 Dec 2026 08:41:20 +0000", "Reply & forward"],
  ["List-Unsubscribe", "<https://short.example/x7Qp?u=alex>", "Newsletter & bulk", "Recipient ID"],
  ["Precedence", "bulk", "Newsletter & bulk", "Claims bulk"],
]);

const plain =
  "Dear colleague,\r\n\r\nYour payslip for November 2026 is ready. Open the attached file and sign in with your company account within 24 hours to avoid a delay in payment.\r\n\r\nHR Team";
const html =
  '<p>Dear colleague,</p><p>Your payslip for November 2026 is ready. <a href="https://contoso-hr-portal.test/login?session=8f3a">https://contoso.example/hr/payslip</a></p><p>Open the attached file and sign in within <b>24 hours</b> to avoid a delay in payment.</p><p><a href="https://short.example/x7Qp">Unsubscribe</a></p><img src="https://cdn-track.test/p.gif?u=abc" width="1" height="1">';

const attachment: Attachment_Serialize = {
  id: ATTACHMENT_ID,
  sha256: "3b1f0c9a5d7e4286b0a1c3d5e7f9012345678901abcdef0123456789abcdef01",
  size: byteLength(ATTACHMENT_CONTENT),
  filename: ATTACHMENT_NAME,
  safe_filename: ATTACHMENT_NAME,
  detected_type: "text/html",
  content_type: "application/pdf",
  content_transfer_encoding: "base64",
  content_disposition: "attachment",
  content_id: null,
  charset: null,
  binary: false,
};

const iocs: Iocs_Serialize = {
  links: [
    {
      href: "https://contoso-hr-portal.test/login?session=8f3a",
      text: "https://contoso.example/hr/payslip",
      kind: "anchor",
      registered_domain: "contoso-hr-portal.test",
    },
    {
      href: "https://contoso-hr-portal.test/help",
      text: "Help center",
      kind: "anchor",
      registered_domain: "contoso-hr-portal.test",
    },
    {
      href: "https://short.example/x7Qp",
      text: "Unsubscribe",
      kind: "anchor",
      registered_domain: "short.example",
    },
    {
      href: "https://contoso-hr-portal.test/submit",
      text: "",
      kind: "form",
      registered_domain: "contoso-hr-portal.test",
    },
    {
      href: "mailto:hr-support@mailbox-relay.test",
      text: "HR Support",
      kind: "other",
      registered_domain: "mailbox-relay.test",
    },
  ],
  domains: [
    {
      domain: "contoso-hr-portal.test",
      registered_domain: "contoso-hr-portal.test",
      punycode: false,
      sources: ["link"],
    },
    {
      domain: "c0ntoso-hr.test",
      registered_domain: "c0ntoso-hr.test",
      punycode: false,
      sources: ["header"],
    },
    {
      domain: "relay2.mailbox-relay.test",
      registered_domain: "mailbox-relay.test",
      punycode: false,
      sources: ["header", "link"],
    },
    {
      domain: "short.example",
      registered_domain: "short.example",
      punycode: false,
      sources: ["link"],
    },
    {
      domain: "cdn-track.test",
      registered_domain: "cdn-track.test",
      punycode: false,
      sources: ["link"],
    },
  ],
  ips: [
    { value: "203.0.113.45", type: "ipv4", source: "received" },
    { value: "198.51.100.7", type: "ipv4", source: "received" },
    { value: "2001:db8::25", type: "ipv6", source: "received" },
  ],
  images: [
    {
      src: "https://cdn-track.test/p.gif?u=abc",
      type: "remote",
      file_type: "gif",
      content_id: null,
    },
    {
      src: "cid:logo@contoso.example",
      type: "cid",
      file_type: null,
      content_id: "logo@contoso.example",
    },
    { src: "data:image/png;base64,iVBORw0KGgo=", type: "data", file_type: "png", content_id: null },
  ],
};

const findings: Finding[] = [
  {
    code: "auth.spf_fail",
    severity: "risk",
    summary: "SPF failed: the sending server is not allowed to send for this domain",
    why: "SPF lists the servers a domain permits to send its mail. A failure means the message came from somewhere else, which is typical of spoofing.",
    anchors: [{ kind: "header", index: 1 }],
  },
  {
    code: "auth.dmarc_fail",
    severity: "risk",
    summary: "DMARC failed: the From domain is not aligned with SPF or DKIM",
    why: "DMARC ties the visible From address to the checks that ran. Without alignment the sender identity cannot be trusted.",
    anchors: [{ kind: "header", index: 0 }],
  },
  {
    code: "header.reply_to_mismatch",
    severity: "risk",
    summary: "Replies go to a different domain than the sender",
    why: "Attackers set Reply-To so an answer reaches them while the From address looks legitimate.",
    anchors: [{ kind: "header", index: 9 }],
  },
  {
    code: "sender.lookalike_domain",
    severity: "risk",
    summary: "Sender domain imitates contoso.example",
    why: "c0ntoso-hr.test swaps the letter o for a zero. Lookalike domains are a common way to impersonate a trusted organisation.",
    anchors: [
      { kind: "header", index: 8 },
      { kind: "ioc", ioc: "domain", index: 1 },
    ],
  },
  {
    code: "attachment.disguised_extension",
    severity: "risk",
    summary: "Payslip_Nov2026.pdf.html looks like a PDF but is a web page",
    why: "The name ends in .pdf before the real .html extension, and the content is HTML. Opening it in a browser would show a page that can ask for your password.",
    anchors: [{ kind: "attachment", index: 0 }],
  },
  {
    code: "link.text_mismatch",
    severity: "risk",
    summary: "A link shows one address but leads to another",
    why: "The text reads contoso.example but the target is contoso-hr-portal.test. Readers trust the text; the browser follows the target.",
    anchors: [
      { kind: "body", marker: 1 },
      { kind: "ioc", ioc: "link", index: 0 },
    ],
  },
  {
    code: "body.tracking_pixel",
    severity: "caution",
    summary: "The message contains a 1x1 tracking image",
    why: "Loading it would tell the sender that and when you opened the mail. Nothing was loaded: remote images stay blocked.",
    anchors: [
      { kind: "body", marker: 2 },
      { kind: "ioc", ioc: "image", index: 0 },
    ],
  },
  {
    code: "link.redirector",
    severity: "caution",
    summary: "A link goes through a redirect service",
    why: "Redirects hide the final destination, so the target cannot be judged from the address alone.",
    anchors: [{ kind: "ioc", ioc: "link", index: 2 }],
  },
  {
    code: "auth.dkim_pass",
    severity: "verified",
    summary: "DKIM signature is valid for c0ntoso-hr.test",
    why: "The message was not altered after signing. It proves nothing about who the sender is: attackers can sign with their own domain.",
    anchors: [{ kind: "header", index: 5 }],
  },
];

const parts = [
  {
    headers: ["Content-Type: text/plain; charset=utf-8"],
    body: plain,
  },
  { headers: ["Content-Type: text/html; charset=utf-8"], body: html },
  {
    headers: [
      `Content-Type: application/pdf; name="${ATTACHMENT_NAME}"`,
      "Content-Transfer-Encoding: base64",
      `Content-Disposition: attachment; filename="${ATTACHMENT_NAME}"`,
    ],
    body: base64Lines(ATTACHMENT_CONTENT),
  },
];

/** Bundled sample message: also what "import" adds in demo mode. */
export const SAMPLE_EML = buildEml(headers, parts, "demo-boundary-1");

export const phishingCase: DemoCase = {
  id: "dec0de01".repeat(8),
  subject: "Action required: your November payslip is ready",
  from: "Contoso HR <hr@c0ntoso-hr.test>",
  date: "2026-12-02T08:13:55Z",
  headers,
  rawEml: SAMPLE_EML,
  attachmentContent: { [ATTACHMENT_ID]: ATTACHMENT_CONTENT },
  safeBody:
    '<p>Dear colleague,</p><p>Your payslip for November 2026 is ready. <a data-ea-anchor="1" data-ea-link="0">https://contoso.example/hr/payslip</a></p><p>Open the attached file and sign in within <b>24 hours</b> to avoid a delay in payment.</p><p><a data-ea-link="2">Unsubscribe</a></p><p data-ea-anchor="2"><em>[Remote image blocked]</em></p>',
  report: {
    report: {
      engine_version: "demo",
      rules_version: 0,
      verdict: "phishing",
      findings,
      document: {
        schema: 1,
        headers: parsedHeaders(headers),
        received: [
          {
            hop: 0,
            from: "mail.c0ntoso-hr.test",
            by: "mx.contoso.example",
            via: null,
            with: "ESMTPS",
            id: "4f2a",
            for: null,
            envelope_from: null,
            envelope_sender: null,
            date: "Wed, 2 Dec 2026 08:14:09 +0000",
            date_utc: "2026-12-02T08:14:09Z",
            delay_s: 7,
          },
          {
            hop: 1,
            from: "relay2.mailbox-relay.test",
            by: "mail.c0ntoso-hr.test",
            via: null,
            with: "SMTP",
            id: "91bc",
            for: null,
            envelope_from: null,
            envelope_sender: null,
            date: "Wed, 2 Dec 2026 08:14:02 +0000",
            date_utc: "2026-12-02T08:14:02Z",
            delay_s: 4,
          },
          {
            hop: 2,
            from: null,
            by: "relay2.mailbox-relay.test",
            via: null,
            with: "HTTP",
            id: null,
            for: null,
            envelope_from: null,
            envelope_sender: null,
            date: "Wed, 2 Dec 2026 08:13:58 +0000",
            date_utc: "2026-12-02T08:13:58Z",
            delay_s: null,
          },
        ],
        attachments: [attachment],
        body: { has_plain: true, has_html: true, charset_plain: "utf-8", charset_html: "utf-8" },
        ioc: iocs,
      },
    },
    auth: {
      spf: "fail",
      dkim: "pass",
      dmarc: "fail",
      arc: "none",
      checked_at: "2026-12-02T08:14:10Z",
    },
    reputation: [],
    score: 82,
    user_verdict: null,
    labels: [],
    note: null,
    stale: false,
  },
};
