import { expect, test } from "vitest";
import type { Attachment_Serialize, ReputationEntry } from "@/ipc/bindings";
import {
  attachmentCards,
  attachmentLookFor,
  doubleExtension,
  mimeOf,
  typeCheck,
} from "./attachments-model";
import type { BodyFinding } from "./body-model";

const att = (over: Partial<Attachment_Serialize> = {}): Attachment_Serialize => ({
  id: "6d0c1f0e-8a52-4c1e-9b7d-3f2a5e1c4b90",
  sha256: "a".repeat(64),
  size: 4198,
  filename: "logo.png",
  safe_filename: "logo.png",
  detected_type: "image/png",
  content_type: "image/png",
  content_transfer_encoding: "base64",
  content_disposition: "inline",
  content_id: "<logo01>",
  charset: null,
  binary: true,
  ...over,
});

const rep = (malicious: number): ReputationEntry => ({
  indicator: "a".repeat(64),
  kind: "file_hash",
  malicious,
  suspicious: 0,
  harmless: 60,
  checked_at: "2026-12-02T08:14:10Z",
});

test("mimeOf strips parameters and rejects non-MIME text", () => {
  expect(mimeOf('Application/PDF; name="x.pdf"')).toBe("application/pdf");
  expect(mimeOf("not a type")).toBeNull();
  expect(mimeOf(null)).toBeNull();
});

test("doubleExtension finds a known type hidden before another", () => {
  expect(doubleExtension("Payslip_Nov2026.pdf.html")).toBe(".pdf.html");
  expect(doubleExtension("report.v2.pdf")).toBeNull();
  expect(doubleExtension("archive.tar.gz")).toBeNull();
  expect(doubleExtension("a.html.htm")).toBeNull();
  expect(doubleExtension("noext")).toBeNull();
});

test("typeCheck: declared, name and sniffed type must agree", () => {
  expect(typeCheck(att())).toBe("verified");
  expect(typeCheck(att({ detected_type: null }))).toBe("unchecked");
  expect(typeCheck(att({ content_type: "application/pdf" }))).toBe("disguised");
  expect(typeCheck(att({ filename: "logo.pdf" }))).toBe("disguised");
  expect(typeCheck(att({ filename: "logo.pdf.png" }))).toBe("disguised");
  expect(typeCheck(att({ filename: "logo.weird", content_type: null }))).toBe("verified");
});

test("cards: shown as, unnamed, findings and reputation", () => {
  const f = { n: 3, attachmentIndexes: [1] } as BodyFinding;
  const [inline, plain] = attachmentCards(
    [
      att(),
      att({ filename: null, safe_filename: null, content_disposition: null, content_id: null }),
    ],
    [f],
    [rep(4)],
  );
  expect(inline).toMatchObject({
    name: "logo.png",
    shownAs: "inline · cid:logo01",
    sizeText: "4.1 KB",
    check: "verified",
    findings: [],
    reputation: { state: "flagged", malicious: 4, suspicious: 0 },
  });
  expect(plain).toMatchObject({ name: "(no file name)", shownAs: "attachment", findings: [3] });
  expect(attachmentCards([att()], [], [rep(0)])[0]?.reputation).toEqual({ state: "clean" });
  expect(attachmentCards([att()], [], [])[0]?.reputation).toEqual({ state: "unchecked" });
});

test("look-for: disguised PDF, double extension, flagged hash", () => {
  const cards = attachmentCards(
    [
      att({
        filename: "Payslip.pdf.html",
        content_type: "application/pdf",
        detected_type: "text/html",
      }),
    ],
    [],
    [rep(14)],
  );
  expect(attachmentLookFor(cards)).toEqual([
    expect.objectContaining({ id: "type", tone: "risk", result: "PDF is HTML" }),
    expect.objectContaining({ id: "ext", tone: "risk", result: ".pdf.html" }),
    expect.objectContaining({ id: "rep", tone: "risk", result: "1 file flagged" }),
  ]);
});

test("look-for: clean, unchecked and name-only mismatch", () => {
  expect(attachmentLookFor([])).toEqual([]);
  const clean = attachmentLookFor(attachmentCards([att()], [], [rep(0)]));
  expect(clean.map((i) => [i.tone, i.result])).toEqual([
    ["verified", "all match"],
    ["verified", "None"],
    ["verified", "clean"],
  ]);
  const unchecked = attachmentLookFor(attachmentCards([att({ detected_type: null })], [], []));
  expect(unchecked.map((i) => i.tone)).toEqual(["neutral", "verified", "neutral"]);
  const byName = attachmentLookFor(attachmentCards([att({ filename: "logo.pdf" })], [], []));
  expect(byName[0]?.result).toBe("name hides PNG");
});
