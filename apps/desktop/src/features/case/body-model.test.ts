import { expect, test } from "vitest";
import { legitCase, phishingCase } from "@/demo";
import { buildSrcDoc } from "@/sandbox/SafeEmailFrame";
import { buildBodyModel, plainText, withHighlights } from "./body-model";

const report = phishingCase.report.report;
const html = phishingCase.safeBody;
const model = buildBodyModel(report, html);

test("numbers findings in reading order: chips, header block, attachments, body", () => {
  expect(model.findings.map((f) => [f.n, f.placement.where])).toEqual([
    [1, "chip"],
    [2, "chip"],
    [3, "chip"],
    [4, "header"],
    [5, "header"],
    [6, "attachment"],
    [7, "body"],
    [8, "body"],
    [9, "body"],
  ]);
  expect(model.findings[0]?.summary).toMatch(/^DMARC/);
  expect(model.findings[6]?.placement).toEqual({
    where: "body",
    selector: '[data-ea-anchor="1"]',
  });
  // Redirector has only an IOC anchor; its link sits in the body between the two markers.
  expect(model.findings[7]?.placement).toEqual({ where: "body", selector: '[data-ea-link="2"]' });
});

test("header block shows From, Reply-To, To with their findings", () => {
  expect(model.headerRows.map((r) => [r.name, r.findings.map((f) => f.n)])).toEqual([
    ["From", [4]],
    ["Reply-To", [5]],
    ["To", []],
  ]);
  expect(model.attachments).toEqual([
    expect.objectContaining({ name: "Payslip_Nov2026.pdf.html", inline: false }),
  ]);
  expect(model.attachments[0]?.findings.map((f) => f.n)).toEqual([6]);
});

test("evidence and clipboard text are defanged", () => {
  const link = model.findings[6];
  expect(link).toMatchObject({ area: "Links", openIn: "iocs" });
  expect(link?.evidence).toEqual([
    { label: "Shows", value: "hxxps://contoso[.]example/hr/payslip" },
    { label: "Goes to", value: "hxxps://contoso-hr-portal[.]test/login?session=8f3a" },
  ]);
  expect(link?.copyText).toBe("hxxps://contoso-hr-portal[.]test/login?session=8f3a");
  const replyTo = model.findings[4];
  expect(replyTo).toMatchObject({ area: "Headers", openIn: "headers", copyText: null });
  expect(model.findings[5]?.evidence.map((r) => r.label)).toEqual([
    "File",
    "Declared type",
    "Detected type",
  ]);
});

test("findings without a visible anchor are listed last", () => {
  const m = buildBodyModel(
    {
      ...report,
      findings: [
        { code: "x", severity: "caution", summary: "Loose", why: "", anchors: [] },
        ...report.findings.slice(0, 1),
      ],
    },
    html,
  );
  expect(m.findings.map((f) => [f.summary.slice(0, 5), f.placement.where, f.area])).toEqual([
    ["SPF f", "chip", "Headers"],
    ["Loose", "none", "Message"],
  ]);
  expect(m.findings[1]?.openIn).toBeNull();
});

test("clean case: verified chips, nothing in the body", () => {
  const m = buildBodyModel(legitCase.report.report, legitCase.safeBody);
  expect(m.chips.every((f) => f.severity === "verified")).toBe(true);
  expect(m.findings.some((f) => f.placement.where === "body")).toBe(false);
});

test("highlight CSS uses only marker and finding numbers and survives the sandbox pass", () => {
  const out = withHighlights(html, model.findings, 7);
  const css = out.slice(html.length);
  expect(css).toContain('[data-ea-anchor="1"]::after{content:"7"');
  expect(css).toContain('[data-ea-link="2"]::after{content:"8"');
  expect(css).toContain('[data-ea-anchor="1"]{outline:2px solid');
  expect(css).not.toMatch(/contoso|https?:|url\(|@import/i);
  const doc = buildSrcDoc(out);
  expect(doc).toContain('content:"9"');
  expect(doc).toContain("img-src data:");
});

test("plain text keeps paragraphs and drops markup", () => {
  const text = plainText(html);
  expect(text.split("\n")[0]).toBe("Dear colleague,");
  expect(text).toContain("within 24 hours to avoid");
  expect(text).not.toMatch(/<|data-ea/);
  expect(plainText("")).toBe("");
});
