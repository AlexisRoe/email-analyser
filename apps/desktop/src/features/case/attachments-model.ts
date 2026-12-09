// Pure view model of the Attachments tab: cards, type check, "What to look for".
// Attachment metadata is hostile input: names and types are shown as text, never used as paths.
import type { Attachment, ReputationEntry } from "@/ipc/bindings";
import { formatSize } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { BodyFinding } from "./body-model";
import type { LookForItem, Tone } from "./headers-model";

const t = strings.attachments;

/** Extension → MIME type, for the name check. Unknown extensions are not judged. */
const EXT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  html: "text/html",
  htm: "text/html",
  txt: "text/plain",
  csv: "text/csv",
  ics: "text/calendar",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  svg: "image/svg+xml",
  zip: "application/zip",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  exe: "application/x-msdownload",
};

/** Short names for the "PDF is HTML" summary. */
const TYPE_NAMES: Record<string, string> = {
  "application/pdf": "PDF",
  "text/html": "HTML",
  "text/plain": "text",
  "image/png": "PNG",
  "image/jpeg": "JPEG",
  "application/zip": "ZIP",
  "application/x-msdownload": "EXE",
};

export type TypeCheck = "disguised" | "verified" | "unchecked";

export type ReputationBadge =
  | { state: "unchecked" }
  | { state: "clean" }
  | { state: "flagged"; malicious: number; suspicious: number };

export type AttachmentCard = {
  id: string;
  index: number;
  name: string;
  claimed: string;
  actual: string;
  shownAs: string;
  size: number;
  sizeText: string;
  sha256: string;
  check: TypeCheck;
  /** ".pdf.html" when the name hides its real extension behind another; null otherwise. */
  doubleExtension: string | null;
  reputation: ReputationBadge;
  /** Numbers of the findings that point at this attachment. */
  findings: number[];
};

/** `type/subtype` without parameters, lower-case; null when missing or not a MIME type. */
export function mimeOf(value: string | null | undefined): string | null {
  const m = value?.split(";")[0]?.trim().toLowerCase();
  return m && /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(m) ? m : null;
}

function extensions(name: string): string[] {
  const base = name.split(/[\\/]/).at(-1) ?? "";
  return base
    .split(".")
    .slice(1)
    .map((e) => e.trim().toLowerCase());
}

/** ".pdf.html" when a known extension sits before a different final one. */
export function doubleExtension(name: string): string | null {
  const ext = extensions(name);
  const last = ext.at(-1);
  const before = ext.at(-2);
  if (last === undefined || before === undefined) return null;
  const a = EXT_TYPES[before];
  const b = EXT_TYPES[last];
  return a !== undefined && b !== undefined && a !== b ? `.${before}.${last}` : null;
}

/** Disguised: the sniffed type differs from the declared type or from what the name suggests. */
export function typeCheck(a: Pick<Attachment, "filename" | "content_type" | "detected_type">) {
  const actual = mimeOf(a.detected_type);
  if (actual === null) return "unchecked" as const;
  const claimed = mimeOf(a.content_type);
  const last = extensions(a.filename ?? "").at(-1);
  const byName = last === undefined ? undefined : EXT_TYPES[last];
  const disguised =
    (claimed !== null && claimed !== actual) ||
    (byName !== undefined && byName !== actual) ||
    doubleExtension(a.filename ?? "") !== null;
  return disguised ? ("disguised" as const) : ("verified" as const);
}

function shownAs(a: Attachment): string {
  const inline = a.content_disposition?.trim().toLowerCase().startsWith("inline") ?? false;
  const cid = a.content_id?.trim().replace(/^<|>$/g, "");
  const kind = inline ? t.inline : t.attachment;
  return cid ? `${kind} · cid:${cid}` : kind;
}

function reputationOf(sha256: string, reputation: readonly ReputationEntry[]): ReputationBadge {
  const e = reputation.find((r) => r.kind === "file_hash" && r.indicator === sha256);
  if (e === undefined) return { state: "unchecked" };
  if (e.malicious + e.suspicious === 0) return { state: "clean" };
  return { state: "flagged", malicious: e.malicious, suspicious: e.suspicious };
}

export function attachmentCards(
  attachments: readonly Attachment[],
  findings: readonly BodyFinding[],
  reputation: readonly ReputationEntry[],
): AttachmentCard[] {
  return attachments.map((a, index) => ({
    id: a.id,
    index,
    name: a.filename ?? a.safe_filename ?? t.unnamed,
    claimed: mimeOf(a.content_type) ?? t.unknown,
    actual: mimeOf(a.detected_type) ?? t.unknown,
    shownAs: shownAs(a),
    size: a.size,
    sizeText: formatSize(a.size),
    sha256: a.sha256,
    check: typeCheck(a),
    doubleExtension: doubleExtension(a.filename ?? ""),
    reputation: reputationOf(a.sha256, reputation),
    findings: findings.filter((f) => f.attachmentIndexes.includes(index)).map((f) => f.n),
  }));
}

const typeName = (mime: string) => TYPE_NAMES[mime] ?? mime;

/** What clean attachments would show, and what these show. */
export function attachmentLookFor(cards: readonly AttachmentCard[]): LookForItem[] {
  if (cards.length === 0) return [];
  const item = (id: string, tone: Tone, expect: string, result: string): LookForItem => ({
    id,
    tone,
    expect,
    result,
  });

  const disguised = cards.find((c) => c.check === "disguised");
  const checked = cards.some((c) => c.check !== "unchecked");
  const types = disguised
    ? item(
        "type",
        "risk",
        t.lookForType,
        disguised.claimed === disguised.actual
          ? t.nameIs(typeName(disguised.actual))
          : t.typeIs(typeName(disguised.claimed), typeName(disguised.actual)),
      )
    : checked
      ? item("type", "verified", t.lookForType, t.allMatch)
      : item("type", "neutral", t.lookForType, t.notChecked);

  const doubled = cards.find((c) => c.doubleExtension !== null)?.doubleExtension ?? null;
  const ext = doubled
    ? item("ext", "risk", t.lookForExt, doubled)
    : item("ext", "verified", t.lookForExt, t.none);

  const flagged = cards.filter((c) => c.reputation.state === "flagged").length;
  const clean = cards.every((c) => c.reputation.state === "clean");
  const rep =
    flagged > 0
      ? item("rep", "risk", t.lookForRep, t.flaggedFiles(flagged))
      : clean
        ? item("rep", "verified", t.lookForRep, t.clean)
        : item("rep", "neutral", t.lookForRep, t.notChecked);

  return [types, ext, rep];
}
