import { buildEml, headerRows, parsedHeaders } from "./helpers";
import type { DemoCase } from "./types";

const headers = headerRows([
  [
    "Authentication-Results",
    "mx.contoso.example; spf=pass smtp.mailfrom=bounce.news.example.org; dkim=pass header.d=news.example.org; dmarc=none header.from=news.example.org",
    "Authentication",
    "No DMARC policy published",
  ],
  ["Received-SPF", "pass (mx.contoso.example: 198.51.100.77 is permitted)", "Authentication"],
  [
    "Received",
    "from out.news.example.org (out.news.example.org [198.51.100.77]) by mx.contoso.example with ESMTPS id c3e9; Mon, 30 Nov 2026 06:00:41 +0000",
    "Routing",
  ],
  [
    "DKIM-Signature",
    "v=1; a=rsa-sha256; d=news.example.org; s=m1; b=ZGVtby1zaWduYXR1cmU=",
    "Authentication",
  ],
  [
    "Return-Path",
    "<bounce@bounce.news.example.org>",
    "Identity",
    "Return-Path domain differs from From domain",
  ],
  ["From", "Example Weekly <news@news.example.org>", "Identity"],
  ["To", "Alex Example <alex@contoso.example>", "Identity"],
  ["Subject", "Your weekly digest: 5 stories"],
  ["Date", "Mon, 30 Nov 2026 06:00:30 +0000"],
  ["Message-ID", "<digest-1130@news.example.org>", "Identity"],
  ["List-Unsubscribe", "<https://news.example.org/unsub?t=demo>"],
  ["List-Id", "<weekly.news.example.org>"],
  ["Precedence", "bulk"],
  ["MIME-Version", "1.0"],
  ["Content-Type", 'multipart/alternative; boundary="demo-boundary-3"'],
]);

const plain =
  "Your weekly digest\r\n\r\n1. Story one\r\n2. Story two\r\n\r\nUnsubscribe: https://news.example.org/unsub?t=demo";
const html =
  '<h2>Your weekly digest</h2><ol><li><a href="https://news.example.org/s/1?utm=mail">Story one</a></li><li><a href="https://news.example.org/s/2?utm=mail">Story two</a></li></ol><img src="https://pixel.news.example.org/o.gif?r=42" width="1" height="1"><p><a href="https://news.example.org/unsub?t=demo">Unsubscribe</a></p>';

const rawEml = buildEml(
  headers,
  [
    { headers: ["Content-Type: text/plain; charset=utf-8"], body: plain },
    { headers: ["Content-Type: text/html; charset=utf-8"], body: html },
  ],
  "demo-boundary-3",
);

export const newsletterCase: DemoCase = {
  id: "dec0de03".repeat(8),
  subject: "Your weekly digest: 5 stories",
  from: "Example Weekly <news@news.example.org>",
  date: "2026-11-30T06:00:30Z",
  headers,
  rawEml,
  attachmentContent: {},
  safeBody:
    '<h2>Your weekly digest</h2><ol><li><a data-ea-link="0">Story one</a></li><li><a data-ea-link="1">Story two</a></li></ol><p data-ea-anchor="1"><em>[Remote image blocked]</em></p><p><a data-ea-link="2">Unsubscribe</a></p>',
  report: {
    report: {
      engine_version: "demo",
      rules_version: 0,
      verdict: "suspicious",
      findings: [
        {
          code: "body.tracking_pixel",
          severity: "caution",
          summary: "The message contains a 1x1 tracking image",
          why: "Loading it would tell the sender that and when you opened the mail. Nothing was loaded: remote images stay blocked.",
          anchors: [
            { kind: "body", marker: 1 },
            { kind: "ioc", ioc: "image", index: 0 },
          ],
        },
        {
          code: "auth.dmarc_none",
          severity: "caution",
          summary: "The sender domain publishes no DMARC policy",
          why: "Without a policy nobody can tell receivers to reject forged mail from this domain.",
          anchors: [{ kind: "header", index: 0 }],
        },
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
          summary: "DKIM signature is valid for news.example.org",
          why: "The message was signed by the sender's own domain and not altered in transit.",
          anchors: [{ kind: "header", index: 3 }],
        },
        {
          code: "header.list_unsubscribe",
          severity: "verified",
          summary: "Has a List-Unsubscribe header",
          why: "Bulk senders that follow the rules offer a one-click opt-out.",
          anchors: [{ kind: "header", index: 10 }],
        },
      ],
      document: {
        schema: 1,
        headers: parsedHeaders(headers),
        received: [
          {
            hop: 0,
            from: "out.news.example.org",
            by: "mx.contoso.example",
            via: null,
            with: "ESMTPS",
            id: "c3e9",
            for: null,
            envelope_from: null,
            envelope_sender: null,
            date: "Mon, 30 Nov 2026 06:00:41 +0000",
            date_utc: "2026-11-30T06:00:41Z",
            delay_s: 11,
          },
        ],
        attachments: [],
        body: { has_plain: true, has_html: true, charset_plain: "utf-8", charset_html: "utf-8" },
        ioc: {
          links: [
            {
              href: "https://news.example.org/s/1?utm=mail",
              text: "Story one",
              kind: "anchor",
              registered_domain: "example.org",
            },
            {
              href: "https://news.example.org/s/2?utm=mail",
              text: "Story two",
              kind: "anchor",
              registered_domain: "example.org",
            },
            {
              href: "https://news.example.org/unsub?t=demo",
              text: "Unsubscribe",
              kind: "anchor",
              registered_domain: "example.org",
            },
          ],
          domains: [
            {
              domain: "news.example.org",
              registered_domain: "example.org",
              punycode: false,
              sources: ["link", "header"],
            },
            {
              domain: "pixel.news.example.org",
              registered_domain: "example.org",
              punycode: false,
              sources: ["link"],
            },
          ],
          ips: [{ value: "198.51.100.77", type: "ipv4", source: "received" }],
          images: [
            {
              src: "https://pixel.news.example.org/o.gif?r=42",
              type: "remote",
              file_type: "gif",
              content_id: null,
            },
          ],
        },
      },
    },
    auth: {
      spf: "pass",
      dkim: "pass",
      dmarc: "none",
      arc: "none",
      checked_at: "2026-11-30T06:00:42Z",
    },
    reputation: [],
    score: 41,
    user_verdict: null,
    labels: [{ name: "Newsletter", color: "gray" }],
    note: null,
    stale: false,
  },
};
