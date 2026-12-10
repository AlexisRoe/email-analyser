import { expect, test } from "vitest";
import { z } from "zod";
import { DEMO_CASES, phishingCase, SAMPLE_EML } from "./index";

const nullableStr = z.string().nullable();
const hex64 = z.string().regex(/^[0-9a-f]{64}$/);
const authStatus = z.enum([
  "pass",
  "fail",
  "softfail",
  "neutral",
  "none",
  "temperror",
  "permerror",
]);

const anchor = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("body"), marker: z.number().int().min(0) }),
  z.strictObject({ kind: z.literal("header"), index: z.number().int().min(0) }),
  z.strictObject({ kind: z.literal("attachment"), index: z.number().int().min(0) }),
  z.strictObject({
    kind: z.literal("ioc"),
    ioc: z.enum(["link", "domain", "ip", "image"]),
    index: z.number().int().min(0),
  }),
]);

const header = z.strictObject({ name: z.string().min(1), value: z.string(), raw_b64: nullableStr });
const hop = z.strictObject({
  hop: z.number().int().min(0),
  from: nullableStr,
  by: nullableStr,
  via: nullableStr,
  with: nullableStr,
  id: nullableStr,
  for: nullableStr,
  envelope_from: nullableStr,
  envelope_sender: nullableStr,
  date: nullableStr,
  date_utc: nullableStr,
  delay_s: z.number().nullable(),
});
const attachment = z.strictObject({
  id: z.uuid(),
  sha256: hex64,
  size: z.number().int().min(0),
  filename: nullableStr,
  safe_filename: nullableStr,
  detected_type: nullableStr,
  content_type: nullableStr,
  content_transfer_encoding: nullableStr,
  content_disposition: nullableStr,
  content_id: nullableStr,
  charset: nullableStr,
  binary: z.boolean(),
});
const iocs = z.strictObject({
  links: z.array(
    z.strictObject({
      href: z.string(),
      text: z.string(),
      kind: z.enum(["anchor", "form", "image", "other"]),
      registered_domain: nullableStr,
    }),
  ),
  domains: z.array(
    z.strictObject({
      domain: z.string(),
      registered_domain: z.string(),
      punycode: z.boolean(),
      sources: z.array(z.enum(["link", "header"])),
    }),
  ),
  ips: z.array(
    z.strictObject({
      value: z.string(),
      type: z.enum(["ipv4", "ipv6"]),
      source: z.enum(["received", "body"]),
    }),
  ),
  images: z.array(
    z.strictObject({
      src: z.string(),
      type: z.enum(["remote", "cid", "data"]),
      file_type: nullableStr,
      content_id: nullableStr,
    }),
  ),
});
const verdict = z.enum(["unknown", "clean", "suspicious", "phishing", "malicious"]);
const label = z.strictObject({
  name: z.string().min(1),
  color: z.enum(["red", "orange", "yellow", "green", "blue", "purple", "gray"]),
});
const storedReport = z.strictObject({
  report: z.strictObject({
    engine_version: z.string(),
    rules_version: z.number().int(),
    verdict,
    findings: z.array(
      z.strictObject({
        code: z.string().min(1),
        severity: z.enum(["risk", "caution", "verified"]),
        summary: z.string().min(1),
        why: z.string().min(1),
        anchors: z.array(anchor),
      }),
    ),
    document: z.strictObject({
      schema: z.number().int(),
      headers: z.array(header),
      received: z.array(hop),
      attachments: z.array(attachment),
      body: z.strictObject({
        has_plain: z.boolean(),
        has_html: z.boolean(),
        charset_plain: nullableStr,
        charset_html: nullableStr,
      }),
      ioc: iocs,
    }),
  }),
  auth: z
    .strictObject({
      spf: authStatus,
      dkim: authStatus,
      dmarc: authStatus,
      arc: authStatus,
      checked_at: z.iso.datetime(),
    })
    .nullable(),
  reputation: z.array(z.unknown()),
  score: z.number().int().min(0).max(100),
  user_verdict: z.enum(["phishing", "spam", "legitimate"]).nullable(),
  labels: z.array(label),
  notes: z.array(z.never()),
  stale: z.boolean(),
});
const headerRow = z.strictObject({
  name: z.string().min(1),
  value: z.string(),
  group: nullableStr,
  flag: nullableStr,
});

test.each(DEMO_CASES.map((c) => [c.subject, c] as const))("fixture is well-formed: %s", (_, c) => {
  expect(hex64.safeParse(c.id).success).toBe(true);
  expect(storedReport.safeParse(c.report).success).toBe(true);
  expect(z.array(headerRow).safeParse(c.headers).success).toBe(true);
  expect(Number.isNaN(Date.parse(c.date))).toBe(false);
});

test.each(DEMO_CASES.map((c) => [c.subject, c] as const))(
  "anchors point inside the document: %s",
  (_, c) => {
    const doc = c.report.report.document;
    const lengths = {
      link: doc.ioc.links.length,
      domain: doc.ioc.domains.length,
      ip: doc.ioc.ips.length,
      image: doc.ioc.images.length,
    };
    for (const f of c.report.report.findings) {
      for (const a of f.anchors) {
        if (a.kind === "header") expect(a.index).toBeLessThan(doc.headers.length);
        if (a.kind === "attachment") expect(a.index).toBeLessThan(doc.attachments.length);
        if (a.kind === "ioc") expect(a.index).toBeLessThan(lengths[a.ioc]);
      }
    }
  },
);

test("fixture ids and finding codes are unique", () => {
  expect(new Set(DEMO_CASES.map((c) => c.id)).size).toBe(DEMO_CASES.length);
  for (const c of DEMO_CASES) {
    const codes = c.report.report.findings.map((f) => f.code);
    expect(new Set(codes).size).toBe(codes.length);
  }
});

test("document headers match the header table", () => {
  for (const c of DEMO_CASES) {
    expect(c.report.report.document.headers.map((h) => [h.name, h.value])).toEqual(
      c.headers.map((h) => [h.name, h.value]),
    );
  }
});

test("phishing case has the agreed shape", () => {
  const r = phishingCase.report;
  const doc = r.report.document;
  expect(r.score).toBe(82);
  expect(r.report.verdict).toBe("phishing");
  expect(r.auth).toMatchObject({ spf: "fail", dmarc: "fail" });
  expect(r.report.findings).toHaveLength(9);
  expect(doc.headers).toHaveLength(31);
  const { links, domains, ips, images } = doc.ioc;
  expect(links.length + domains.length + ips.length + images.length).toBe(16);
  expect(doc.attachments.map((a) => a.filename)).toEqual(["Payslip_Nov2026.pdf.html"]);
  expect(doc.attachments[0]).toMatchObject({
    content_type: "application/pdf",
    detected_type: "text/html",
  });
  expect(images.some((i) => i.type === "remote")).toBe(true);
  const codes = r.report.findings.map((f) => f.code);
  expect(codes).toContain("header.reply_to_mismatch");
  expect(codes).toContain("link.text_mismatch");
  expect(phishingCase.headers.find((h) => h.name === "Reply-To")?.flag).toBeTruthy();
});

test("cases differ in verdict", () => {
  expect(DEMO_CASES.map((c) => c.report.report.verdict)).toEqual([
    "phishing",
    "clean",
    "suspicious",
  ]);
});

test("the sample .eml is the phishing message", () => {
  expect(SAMPLE_EML).toBe(phishingCase.rawEml);
  expect(SAMPLE_EML).toContain("Subject: Action required: your November payslip is ready");
  expect(SAMPLE_EML).toContain('filename="Payslip_Nov2026.pdf.html"');
  expect(SAMPLE_EML.endsWith("--demo-boundary-1--\r\n")).toBe(true);
});

test("fixtures are synthetic: reserved domains only", () => {
  const text = JSON.stringify(DEMO_CASES.map((c) => [c.rawEml, c.report]));
  const domains = text.match(/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|de|io)\b/g) ?? [];
  // `.org` appears only as example.org
  expect(domains.every((d) => /^(?:[a-z0-9-]+\.)*example\.org$/.test(d))).toBe(true);
});

test("safe bodies hold no scripts, handlers, or URL attributes", () => {
  for (const c of DEMO_CASES) {
    expect(c.safeBody).not.toMatch(/<script|<iframe|<form|\son\w+=|\s(?:src|href|srcset|style)=/i);
  }
});
