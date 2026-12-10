import type { Anchor, Finding, IocKind, Report, Severity } from "@/ipc/bindings";
import { defang } from "@/lib/defang";
import { strings } from "@/lib/strings";

export type { Severity };

const t = strings.body;

/** Header rows shown in the email header block, in display order. */
const BLOCK_HEADERS = ["from", "reply-to", "to"] as const;
type BlockHeader = (typeof BLOCK_HEADERS)[number];

/** Where a finding's numbered badge sits. */
export type Placement =
  | { where: "chip" }
  | { where: "header"; row: BlockHeader }
  | { where: "attachment"; index: number }
  | { where: "body"; selector: string }
  | { where: "none" };

export type CaseSection = "headers" | "attachments" | "iocs";

export type EvidenceRow = { label: string; value: string };

/** One finding, numbered in reading order, with everything the Body tab shows for it. */
export type BodyFinding = {
  n: number;
  /** Stable rule id from the engine (`link.text_mismatch`). */
  code: string;
  severity: Severity;
  summary: string;
  why: string;
  /** "Headers", "Links", …: where the evidence lives. */
  area: string;
  placement: Placement;
  evidence: EvidenceRow[];
  /** Defanged indicator for the clipboard; null when the finding has none. */
  copyText: string | null;
  openIn: CaseSection | null;
  /** `document.headers` indexes the finding points at. */
  headerIndexes: number[];
  /** `document.attachments` indexes the finding points at. */
  attachmentIndexes: number[];
  /** `document.ioc` entries the finding points at. */
  iocs: { ioc: IocKind; index: number }[];
};

export type HeaderRow = { name: string; value: string; findings: BodyFinding[] };
export type AttachedFile = {
  name: string;
  size: number;
  inline: boolean;
  findings: BodyFinding[];
};

export type BodyModel = {
  findings: BodyFinding[];
  chips: BodyFinding[];
  headerRows: HeaderRow[];
  attachments: AttachedFile[];
};

type Doc = Report["document"];

const BLOCK_LABELS: Record<BlockHeader, string> = {
  from: t.from,
  "reply-to": t.replyTo,
  to: t.to,
};

const IOC_AREA = { link: t.areaLinks, domain: t.areaDomains, ip: t.areaIps, image: t.areaImages };

/** Elements carrying engine markers, in document order. Parsing is inert: no scripts, no loads. */
function markerOrder(html: string): string[] {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  return [...parsed.querySelectorAll("[data-ea-anchor],[data-ea-link]")].flatMap((el) => {
    const keys: string[] = [];
    const a = el.getAttribute("data-ea-anchor");
    const l = el.getAttribute("data-ea-link");
    if (a !== null) keys.push(`[data-ea-anchor="${a}"]`);
    if (l !== null) keys.push(`[data-ea-link="${l}"]`);
    return keys;
  });
}

function blockIndex(doc: Doc): Map<number, BlockHeader> {
  const out = new Map<number, BlockHeader>();
  for (const name of BLOCK_HEADERS) {
    const i = doc.headers.findIndex((h) => h.name.toLowerCase() === name);
    if (i >= 0) out.set(i, name);
  }
  return out;
}

function placementOf(anchors: Anchor[], block: Map<number, BlockHeader>, markers: string[]) {
  for (const a of anchors) {
    if (a.kind === "header") {
      const row = block.get(a.index);
      return row ? ({ where: "header", row } as const) : ({ where: "chip" } as const);
    }
    if (a.kind === "attachment") return { where: "attachment", index: a.index } as const;
    if (a.kind === "body" && Number.isSafeInteger(a.marker)) {
      return { where: "body", selector: `[data-ea-anchor="${a.marker}"]` } as const;
    }
    if (a.kind === "ioc" && a.ioc === "link" && Number.isSafeInteger(a.index)) {
      const selector = `[data-ea-link="${a.index}"]`;
      if (markers.includes(selector)) return { where: "body", selector } as const;
    }
  }
  return { where: "none" } as const;
}

/** Sort key: header chips, header block, attachments, body (document order), the rest. */
function readingKey(p: Placement, anchors: Anchor[], markers: string[]): [number, number] {
  const first = anchors[0];
  const idx = first && "index" in first ? first.index : 0;
  switch (p.where) {
    case "chip":
      return [0, idx];
    case "header":
      return [1, BLOCK_HEADERS.indexOf(p.row)];
    case "attachment":
      return [2, p.index];
    case "body": {
      const i = markers.indexOf(p.selector);
      return [3, i < 0 ? Number.MAX_SAFE_INTEGER : i];
    }
    default:
      return [4, 0];
  }
}

function evidenceOf(anchors: Anchor[], doc: Doc): EvidenceRow[] {
  const rows: EvidenceRow[] = [];
  for (const a of anchors) {
    if (a.kind === "header") {
      const h = doc.headers[a.index];
      if (h) rows.push({ label: h.name, value: h.value });
    } else if (a.kind === "attachment") {
      const f = doc.attachments[a.index];
      if (f) {
        rows.push({ label: t.file, value: f.safe_filename ?? "" });
        if (f.content_type) rows.push({ label: t.declaredType, value: f.content_type });
        if (f.detected_type) rows.push({ label: t.detectedType, value: f.detected_type });
      }
    } else if (a.kind === "ioc") {
      rows.push(...iocEvidence(a.ioc, a.index, doc));
    }
  }
  const seen = new Set<string>();
  return rows.filter((r) => {
    const key = `${r.label}\u0000${r.value}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function iocEvidence(kind: IocKind, index: number, doc: Doc): EvidenceRow[] {
  const { links, domains, ips, images } = doc.ioc;
  if (kind === "link") {
    const l = links[index];
    if (!l) return [];
    const rows = l.text.trim() === "" ? [] : [{ label: t.shows, value: defang(l.text) }];
    return [...rows, { label: t.goesTo, value: defang(l.href) }];
  }
  if (kind === "domain") {
    const d = domains[index];
    return d ? [{ label: t.domain, value: defang(d.domain) }] : [];
  }
  if (kind === "ip") {
    const ip = ips[index];
    return ip ? [{ label: t.ipAddress, value: defang(ip.value) }] : [];
  }
  const img = images[index];
  return img ? [{ label: t.imageSource, value: defang(img.src) }] : [];
}

function iocValue(a: Anchor, doc: Doc): string | null {
  if (a.kind !== "ioc") return null;
  const { links, domains, ips, images } = doc.ioc;
  const raw =
    a.ioc === "link"
      ? links[a.index]?.href
      : a.ioc === "domain"
        ? domains[a.index]?.domain
        : a.ioc === "ip"
          ? ips[a.index]?.value
          : images[a.index]?.src;
  return raw === undefined ? null : defang(raw);
}

function areaOf(anchors: Anchor[]): string {
  const ioc = anchors.find((a) => a.kind === "ioc");
  if (ioc?.kind === "ioc") return IOC_AREA[ioc.ioc];
  const first = anchors[0];
  if (first?.kind === "header") return t.areaHeaders;
  if (first?.kind === "attachment") return t.areaAttachments;
  if (first?.kind === "body") return t.areaBody;
  return t.areaOther;
}

function openInOf(anchors: Anchor[]): CaseSection | null {
  for (const a of anchors) {
    if (a.kind === "header") return "headers";
    if (a.kind === "attachment") return "attachments";
    if (a.kind === "ioc") return "iocs";
  }
  return null;
}

/** Numbers the findings in the order a reader meets them and places each one. */
export function buildBodyModel(report: Report, safeHtml: string): BodyModel {
  const doc = report.document;
  const markers = markerOrder(safeHtml);
  const block = blockIndex(doc);

  const sorted = report.findings
    .map((f: Finding, i) => {
      const placement = placementOf(f.anchors, block, markers);
      return { f, i, placement, key: readingKey(placement, f.anchors, markers) };
    })
    .sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.i - b.i);

  const findings: BodyFinding[] = sorted.map(({ f, placement }, i) => ({
    n: i + 1,
    code: f.code,
    severity: f.severity,
    summary: f.summary,
    why: f.why,
    area: areaOf(f.anchors),
    placement,
    evidence: evidenceOf(f.anchors, doc),
    copyText: f.anchors.map((a) => iocValue(a, doc)).find((v) => v !== null) ?? null,
    openIn: openInOf(f.anchors),
    headerIndexes: f.anchors.flatMap((a) => (a.kind === "header" ? [a.index] : [])),
    attachmentIndexes: f.anchors.flatMap((a) => (a.kind === "attachment" ? [a.index] : [])),
    iocs: f.anchors.flatMap((a) => (a.kind === "ioc" ? [{ ioc: a.ioc, index: a.index }] : [])),
  }));

  const headerRows: HeaderRow[] = [...block.entries()]
    .sort((a, b) => BLOCK_HEADERS.indexOf(a[1]) - BLOCK_HEADERS.indexOf(b[1]))
    .map(([index, row]) => ({
      name: BLOCK_LABELS[row],
      value: doc.headers[index]?.value ?? "",
      findings: findings.filter((f) => f.placement.where === "header" && f.placement.row === row),
    }));

  const attachments: AttachedFile[] = doc.attachments.map((a, index) => ({
    name: a.safe_filename ?? "",
    size: a.size,
    inline: a.content_disposition === "inline",
    findings: findings.filter(
      (f) => f.placement.where === "attachment" && f.placement.index === index,
    ),
  }));

  return {
    findings,
    chips: findings.filter((f) => f.placement.where === "chip"),
    headerRows,
    attachments,
  };
}

/** Colours inside the frame: the frame has no access to the app's CSS variables. */
const FRAME_COLOURS: Record<Severity, { soft: string; strong: string; text: string }> = {
  risk: { soft: "#fde2e2", strong: "#c62828", text: "#ffffff" },
  caution: { soft: "#fdf3c4", strong: "#eab308", text: "#1f2937" },
  verified: { soft: "#dcfce7", strong: "#15803d", text: "#ffffff" },
};

/**
 * Appends highlight CSS to already-sanitised HTML. Selectors and badge text come only from
 * engine marker numbers and finding numbers, never from email content. The style goes last:
 * DOMPurify drops a leading `<style>`.
 */
export function withHighlights(
  safeHtml: string,
  findings: readonly BodyFinding[],
  selected: number | null,
): string {
  const rules = findings.flatMap((f) => {
    if (f.placement.where !== "body") return [];
    const s = f.placement.selector;
    const c = FRAME_COLOURS[f.severity];
    const out = [
      `${s}{background:${c.soft};border-radius:4px;padding:0 3px}`,
      `${s}::after{content:"${f.n}";display:inline-block;margin-left:4px;min-width:1.3em;border-radius:999px;background:${c.strong};color:${c.text};font:600 11px/1.5 system-ui,sans-serif;text-align:center;vertical-align:middle}`,
    ];
    if (f.n === selected) out.push(`${s}{outline:2px solid #2563eb;outline-offset:2px}`);
    return out;
  });
  const base = "body{font:15px/1.6 system-ui,sans-serif;color:#111827;margin:24px}";
  return `${safeHtml}<style>${base}${rules.join("")}</style>`;
}

const BLOCK_TAGS = new Set([
  "P",
  "DIV",
  "BR",
  "LI",
  "TR",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "BLOCKQUOTE",
  "PRE",
  "TABLE",
  "UL",
  "OL",
]);

/** Text of the sanitised HTML with line breaks at block elements. Inert parse, text only. */
export function plainText(safeHtml: string): string {
  const parsed = new DOMParser().parseFromString(safeHtml, "text/html");
  let out = "";
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) out += node.textContent ?? "";
    const block = node.nodeType === Node.ELEMENT_NODE && BLOCK_TAGS.has(node.nodeName);
    if (block && !out.endsWith("\n")) out += "\n";
    for (const child of node.childNodes) walk(child);
    if (block && !out.endsWith("\n")) out += "\n";
  };
  walk(parsed.body);
  return out.replace(/\n{3,}/g, "\n\n").trim();
}
