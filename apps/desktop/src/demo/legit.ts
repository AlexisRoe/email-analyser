import { buildEml, headerRows, parsedHeaders } from "./helpers";
import type { DemoCase } from "./types";

const headers = headerRows([
  [
    "Authentication-Results",
    "mx.contoso.example; spf=pass smtp.mailfrom=contoso.example; dkim=pass header.d=contoso.example; dmarc=pass header.from=contoso.example",
    "Authentication",
  ],
  ["Received-SPF", "pass (mx.contoso.example: 192.0.2.10 is permitted)", "Authentication"],
  [
    "Received",
    "from mail.contoso.example (mail.contoso.example [192.0.2.10]) by mx.contoso.example with ESMTPS id 77d1; Tue, 1 Dec 2026 14:02:11 +0000",
    "Routing",
  ],
  [
    "DKIM-Signature",
    "v=1; a=rsa-sha256; d=contoso.example; s=corp; b=ZGVtby1zaWduYXR1cmU=",
    "Authentication",
  ],
  ["Return-Path", "<dana.lee@contoso.example>", "Identity"],
  ["From", "Dana Lee <dana.lee@contoso.example>", "Identity"],
  ["To", "Alex Example <alex@contoso.example>", "Identity"],
  ["Subject", "Q4 planning notes"],
  ["Date", "Tue, 1 Dec 2026 14:02:03 +0000"],
  ["Message-ID", "<20261201140203.1a2b@contoso.example>", "Identity"],
  ["MIME-Version", "1.0"],
  ["Content-Type", 'multipart/alternative; boundary="demo-boundary-2"'],
]);

const plain =
  "Hi Alex,\r\n\r\nNotes from today's planning session are on the wiki: https://wiki.contoso.example/q4\r\n\r\nThanks,\r\nDana";
const html =
  '<p>Hi Alex,</p><p>Notes from today\'s planning session are on the <a href="https://wiki.contoso.example/q4">wiki</a>.</p><p>Thanks,<br>Dana</p>';

const rawEml = buildEml(
  headers,
  [
    { headers: ["Content-Type: text/plain; charset=utf-8"], body: plain },
    { headers: ["Content-Type: text/html; charset=utf-8"], body: html },
  ],
  "demo-boundary-2",
);

export const legitCase: DemoCase = {
  id: "dec0de02".repeat(8),
  subject: "Q4 planning notes",
  from: "Dana Lee <dana.lee@contoso.example>",
  date: "2026-12-01T14:02:03Z",
  headers,
  rawEml,
  attachmentContent: {},
  safeBody:
    '<p>Hi Alex,</p><p>Notes from today\'s planning session are on the <a data-ea-link="0">wiki</a>.</p><p>Thanks,<br>Dana</p>',
  report: {
    report: {
      engine_version: "demo",
      rules_version: 0,
      verdict: "clean",
      findings: [
        {
          code: "auth.spf_pass",
          severity: "verified",
          summary: "SPF passed",
          why: "The sending server is on the domain's list of permitted senders.",
          anchors: [{ kind: "header", index: 1 }],
        },
        {
          code: "auth.dkim_pass",
          severity: "verified",
          summary: "DKIM signature is valid for contoso.example",
          why: "The message was signed by the sender's own domain and not altered in transit.",
          anchors: [{ kind: "header", index: 3 }],
        },
        {
          code: "auth.dmarc_pass",
          severity: "verified",
          summary: "DMARC passed",
          why: "The visible From domain matches the domain that passed the checks.",
          anchors: [{ kind: "header", index: 0 }],
        },
      ],
      document: {
        schema: 1,
        headers: parsedHeaders(headers),
        received: [
          {
            hop: 0,
            from: "mail.contoso.example",
            by: "mx.contoso.example",
            via: null,
            with: "ESMTPS",
            id: "77d1",
            for: null,
            envelope_from: null,
            envelope_sender: null,
            date: "Tue, 1 Dec 2026 14:02:11 +0000",
            date_utc: "2026-12-01T14:02:11Z",
            delay_s: 8,
          },
        ],
        attachments: [],
        body: { has_plain: true, has_html: true, charset_plain: "utf-8", charset_html: "utf-8" },
        ioc: {
          links: [
            {
              href: "https://wiki.contoso.example/q4",
              text: "wiki",
              kind: "anchor",
              registered_domain: "contoso.example",
            },
          ],
          domains: [
            {
              domain: "wiki.contoso.example",
              registered_domain: "contoso.example",
              punycode: false,
              sources: ["link"],
            },
          ],
          ips: [{ value: "192.0.2.10", type: "ipv4", source: "received" }],
          images: [],
        },
      },
    },
    auth: {
      spf: "pass",
      dkim: "pass",
      dmarc: "pass",
      arc: "none",
      checked_at: "2026-12-01T14:02:12Z",
    },
    reputation: [],
    score: 4,
    user_verdict: null,
    labels: [{ name: "Work", color: "blue" }],
    note: null,
    stale: false,
  },
};
