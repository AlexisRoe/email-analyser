import type { AuthResults, AuthStatus, ReceivedHop, Severity } from "@/ipc/bindings";
import { strings } from "@/lib/strings";
import type { BodyFinding } from "./body-model";

const t = strings.headers;

/** Colour of a card, cell or dot: finding severities plus neutral blue and grey. */
export type Tone = Severity | "info" | "neutral";

/** One header field as `get_headers` returns it (original order, duplicates kept). */
export type HeaderField = {
  name: string;
  value: string;
  group: string | null;
  flag: string | null;
};

export type Chip = { name: string; text: string };

export type DetectedCard = {
  id: string;
  tone: Tone;
  kicker: string;
  title: string;
  description: string;
  chips: Chip[];
  headers: HeaderField[];
};

export type ScannerSummary = { present: boolean; verdict: string | null };

export type Detected = { cards: DetectedCard[]; notFound: string[]; scanner: ScannerSummary };

const lower = (s: string) => s.toLowerCase();
const fieldsNamed = (rows: readonly HeaderField[], ...names: string[]) =>
  rows.filter((r) => names.includes(lower(r.name)));
const first = (rows: readonly HeaderField[], name: string) =>
  rows.find((r) => lower(r.name) === name)?.value ?? null;

/** Values from email headers are shown as text; long ones are shortened for chips. */
function short(value: string, max = 60): string {
  const v = value.trim();
  return v.length > max ? `${v.slice(0, max - 1)}…` : v;
}

/** "45 s", "28 min", "3 h". */
export function formatDuration(seconds: number): string {
  const s = Math.round(Math.abs(seconds));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  return `${Math.round(s / 3600)} h`;
}

/** Milliseconds since the epoch, or null for a missing or unparsable date. */
function parseDate(value: string | null | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

const WHEN = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

// --- Security scanners ---------------------------------------------------------------------

type Scanner = { id: string; name: string; match: (lowerName: string) => boolean };

const SCANNERS: readonly Scanner[] = [
  {
    id: "defender",
    name: "Microsoft Defender",
    match: (n) =>
      n.startsWith("x-ms-exchange-organization-") ||
      n === "x-forefront-antispam-report" ||
      n.startsWith("x-microsoft-antispam"),
  },
  { id: "proofpoint", name: "Proofpoint", match: (n) => n.startsWith("x-proofpoint-") },
  { id: "mimecast", name: "Mimecast", match: (n) => n.startsWith("x-mimecast-") },
  {
    id: "google",
    name: "Google Workspace",
    match: (n) => n.startsWith("x-gm-") || n.startsWith("x-google-"),
  },
  { id: "barracuda", name: "Barracuda", match: (n) => n.startsWith("x-barracuda-") },
  { id: "spamassassin", name: "SpamAssassin", match: (n) => n.startsWith("x-spam-") },
];

/** `KEY:VALUE;KEY:VALUE;` as Microsoft writes it; keys upper-cased. */
function msPairs(value: string | null): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of (value ?? "").split(";")) {
    const i = part.indexOf(":");
    if (i > 0) out.set(part.slice(0, i).trim().toUpperCase(), part.slice(i + 1).trim());
  }
  return out;
}

const MS_FLAGGED_CATS = new Set([
  "PHSH",
  "HPHSH",
  "SPM",
  "HSPM",
  "MALW",
  "SPOOF",
  "DIMP",
  "UIMP",
  "GIMP",
]);
const MS_SPAM_SFV = new Set(["SPM", "SKS", "SKB", "BLK"]);

const intOf = (v: string | undefined | null) =>
  v !== undefined && v !== null && /^-?\d+$/.test(v.trim()) ? Number.parseInt(v, 10) : null;

/** Chips and verdict from Microsoft's anti-spam headers. */
function defender(rows: readonly HeaderField[]): { chips: Chip[]; verdict: string | null } {
  const m = t.msMeaning;
  const report = msPairs(first(rows, "x-forefront-antispam-report"));
  const antispam = msPairs(first(rows, "x-microsoft-antispam"));
  const scl = intOf(first(rows, "x-ms-exchange-organization-scl") ?? report.get("SCL"));
  const bcl = intOf(antispam.get("BCL") ?? report.get("BCL"));
  const cat = report.get("CAT")?.toUpperCase();
  const sfv = report.get("SFV")?.toUpperCase();
  const ipv = report.get("IPV")?.toUpperCase();
  const authAs = first(rows, "x-ms-exchange-organization-authas");

  const chips: Chip[] = [];
  if (scl !== null) chips.push({ name: `SCL ${scl}`, text: m.scl(scl) });
  if (cat) chips.push({ name: `CAT ${cat}`, text: m.cat[cat] ?? cat });
  if (sfv) chips.push({ name: `SFV ${sfv}`, text: m.sfv[sfv] ?? sfv });
  if (bcl !== null) chips.push({ name: `BCL ${bcl}`, text: m.bcl(bcl) });
  if (ipv) chips.push({ name: `IPV ${ipv}`, text: m.ipv[ipv] ?? ipv });
  if (authAs) chips.push({ name: "AuthAs", text: short(authAs, 30) });

  let verdict: string | null = null;
  if (cat && MS_FLAGGED_CATS.has(cat)) verdict = m.cat[cat] ?? cat;
  else if ((scl !== null && scl >= 5) || (sfv && MS_SPAM_SFV.has(sfv))) verdict = t.spam;
  return { chips, verdict };
}

/** Generic scanners: verdict from the common yes/no spam headers, chips from the raw headers. */
function generic(rows: readonly HeaderField[]): { chips: Chip[]; verdict: string | null } {
  const yes = (name: string, re: RegExp) =>
    rows.some((r) => lower(r.name) === name && re.test(r.value));
  const spam =
    yes("x-spam-flag", /^\s*yes\b/i) ||
    yes("x-spam-status", /^\s*yes\b/i) ||
    yes("x-barracuda-spam-status", /^\s*yes\b/i) ||
    yes("x-proofpoint-spam-details", /\brule=(?:spam|phish|malware)/i);
  const chips = rows.slice(0, 4).map((r) => ({ name: r.name, text: short(r.value, 40) }));
  return { chips, verdict: spam ? t.spam : null };
}

// --- Detection -----------------------------------------------------------------------------

const FORWARD_NAMES = [
  "resent-from",
  "resent-sender",
  "resent-to",
  "resent-cc",
  "resent-date",
  "resent-message-id",
  "x-forwarded-to",
  "x-forwarded-for",
];
const LIST_NAMES = [
  "list-unsubscribe",
  "list-unsubscribe-post",
  "list-id",
  "list-post",
  "precedence",
  "feedback-id",
];

function forwardedCard(rows: readonly HeaderField[]): DetectedCard | null {
  const headers = fieldsNamed(rows, ...FORWARD_NAMES);
  if (headers.length === 0) return null;
  const from = first(rows, "resent-from") ?? first(rows, "resent-sender");
  const resent = parseDate(first(rows, "resent-date"));
  const sent = parseDate(first(rows, "date"));
  const chips = headers.map((h) => {
    if (lower(h.name) === "resent-date" && resent !== null) {
      const at = WHEN.format(resent);
      return {
        name: h.name,
        text: sent === null ? at : `${at}, ${t.later(formatDuration((resent - sent) / 1000))}`,
      };
    }
    return { name: h.name, text: short(h.value) };
  });
  const inThread = fieldsNamed(rows, "in-reply-to", "references").length > 0;
  const why = t.forwardedWhy(
    from === null ? null : short(from),
    resent === null ? null : WHEN.format(resent),
  );
  return {
    id: "forwarded",
    tone: "info",
    kicker: t.forwardedKicker,
    title: t.forwardedTitle,
    description: inThread ? why : `${why} ${t.noConversation}`,
    chips,
    headers,
  };
}

function newsletterCard(rows: readonly HeaderField[], bcl: number | null): DetectedCard | null {
  const headers = fieldsNamed(rows, ...LIST_NAMES);
  const precedence = first(rows, "precedence");
  const claimsBulk = precedence !== null && /^\s*(?:bulk|list|junk)\b/i.test(precedence);
  const unsubscribe = first(rows, "list-unsubscribe");
  const listId = first(rows, "list-id");
  if (!claimsBulk && unsubscribe === null && listId === null) return null;

  const chips: Chip[] = [];
  if (unsubscribe !== null) {
    const query = /\?[^\s>,]*/.exec(unsubscribe)?.[0];
    chips.push({
      name: "List-Unsubscribe",
      text: query ? t.containsQuery(short(query, 30)) : t.present,
    });
  }
  if (precedence !== null) chips.push({ name: "Precedence", text: short(precedence, 20) });
  chips.push({ name: "List-Id", text: listId === null ? t.missing : short(listId, 40) });

  const reasons: string[] = [];
  if (bcl !== null && bcl <= 3) reasons.push(t.notBulk(String(bcl)));
  if (listId === null) reasons.push(t.noListId);
  return {
    id: "newsletter",
    tone: reasons.length > 0 ? "caution" : "neutral",
    kicker: t.newsletterKicker,
    title: t.newsletterTitle,
    description: reasons.length > 0 ? t.newsletterMismatch(reasons.join(" and ")) : t.newsletterOk,
    chips,
    headers,
  };
}

function replyCard(rows: readonly HeaderField[]): DetectedCard | null {
  const headers = fieldsNamed(rows, "in-reply-to", "references");
  if (headers.length === 0) return null;
  return {
    id: "reply",
    tone: "neutral",
    kicker: t.replyKicker,
    title: t.replyTitle,
    description: t.replyWhy,
    chips: headers.map((h) => ({ name: h.name, text: short(h.value, 40) })),
    headers,
  };
}

/** Cards for the tracked header groups present in the message, and the ones that are not. */
export function detect(rows: readonly HeaderField[]): Detected {
  const cards: DetectedCard[] = [];
  const notFound: string[] = [];
  let scannerVerdict: string | null = null;
  let scanners = 0;

  for (const s of SCANNERS) {
    const headers = rows.filter((r) => s.match(lower(r.name)));
    if (headers.length === 0) {
      notFound.push(s.name);
      continue;
    }
    scanners += 1;
    const { chips, verdict } = s.id === "defender" ? defender(rows) : generic(headers);
    if (verdict !== null && scannerVerdict === null) scannerVerdict = `${s.name}: ${verdict}`;
    cards.push({
      id: s.id,
      tone: verdict === null ? "neutral" : "risk",
      kicker: t.scannerKicker(s.name),
      title: verdict === null ? t.scannerClean(s.name) : t.scannerFlagged(s.name, verdict),
      description: verdict === null ? t.scannerCleanWhy : t.scannerFlaggedWhy(s.name),
      chips,
      headers,
    });
  }
  // Scanners with a verdict first.
  cards.sort((a, b) => Number(b.tone === "risk") - Number(a.tone === "risk"));

  const antispam = msPairs(first(rows, "x-microsoft-antispam"));
  const bcl = intOf(antispam.get("BCL"));
  const others: [string, DetectedCard | null][] = [
    [t.tracked.forwarded, forwardedCard(rows)],
    [t.tracked.newsletter, newsletterCard(rows, bcl)],
    [t.tracked.reply, replyCard(rows)],
  ];
  for (const [label, card] of others) {
    if (card) cards.push(card);
    else notFound.unshift(label);
  }
  return {
    cards,
    notFound,
    scanner: { present: scanners > 0, verdict: scannerVerdict },
  };
}

// --- All headers table ---------------------------------------------------------------------

export type TableRow = HeaderField & {
  /** Position in the message; also the `document.headers` index. */
  index: number;
  /** Colour of the value and check; null when nothing points at this header. */
  tone: Tone | null;
};

const RANK: Record<Severity, number> = { risk: 3, caution: 2, verified: 1 };

/** Rows with the colour of the strongest finding on them; flagged rows without one are caution. */
export function tableRows(
  rows: readonly HeaderField[],
  findings: readonly BodyFinding[],
): TableRow[] {
  return rows.map((r, index) => {
    let tone: Severity | null = null;
    for (const f of findings) {
      if (f.headerIndexes.includes(index) && (tone === null || RANK[f.severity] > RANK[tone])) {
        tone = f.severity;
      }
    }
    return { ...r, index, tone: tone ?? (r.flag ? "caution" : null) };
  });
}

/** Group key of a row; ungrouped rows share the empty key (group names are never empty). */
export const groupKey = (r: HeaderField) => r.group ?? "";

export type GroupChip = { key: string; label: string; count: number };

/** One chip per group in order of first appearance, "Other" last. */
export function groupChips(rows: readonly HeaderField[]): GroupChip[] {
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(groupKey(r), (counts.get(groupKey(r)) ?? 0) + 1);
  const chips = [...counts].map(([key, count]) => ({ key, label: key || t.ungrouped, count }));
  return [...chips.filter((c) => c.key !== ""), ...chips.filter((c) => c.key === "")];
}

export type CustomFilter = { id: string; label: string; patterns: string[] };

const PATTERN = /^[A-Za-z0-9*][A-Za-z0-9*_.-]{0,127}$/;
const MAX_PATTERNS = 16;

/** "X-MS-*, X-Spam-*" → lower-cased patterns; null when invalid. User input, never email data. */
export function parsePatterns(input: string): string[] | null {
  const parts = input
    .split(/[\s,]+/)
    .map((p) => p.trim())
    .filter((p) => p !== "");
  if (parts.length === 0 || parts.length > MAX_PATTERNS) return null;
  if (!parts.every((p) => PATTERN.test(p))) return null;
  return [...new Set(parts.map(lower))];
}

/** Case-insensitive glob with `*` only; no regex, so no backtracking on hostile names. */
export function globMatch(pattern: string, name: string): boolean {
  const n = lower(name);
  const parts = pattern.split("*");
  if (parts.length === 1) return n === pattern;
  const head = parts[0] ?? "";
  const tail = parts[parts.length - 1] ?? "";
  if (!n.startsWith(head) || n.length < head.length + tail.length || !n.endsWith(tail))
    return false;
  let pos = head.length;
  const end = n.length - tail.length;
  for (const mid of parts.slice(1, -1)) {
    if (mid === "") continue;
    const at = n.indexOf(mid, pos);
    if (at < 0 || at + mid.length > end) return false;
    pos = at + mid.length;
  }
  return true;
}

export type SortKey = "order" | "name" | "group" | "flagged";
export const SORT_KEYS: readonly SortKey[] = ["order", "name", "group", "flagged"];

export type HeaderFilter = {
  search: string;
  /** Selected group keys and custom filter ids; empty = all. Selections are OR-ed. */
  selected: readonly string[];
  customs: readonly CustomFilter[];
  flaggedOnly: boolean;
  sort: SortKey;
};

/** Search, selection and "flagged only" combine (AND); selected groups and custom filters OR. */
export function filterRows(rows: readonly TableRow[], f: HeaderFilter): TableRow[] {
  const q = lower(f.search.trim());
  const groups = new Set(f.selected);
  const customs = f.customs.filter((c) => groups.has(c.id));
  const out = rows.filter((r) => {
    if (f.flaggedOnly && !r.flag) return false;
    if (q && !lower(r.name).includes(q) && !lower(r.value).includes(q)) return false;
    if (groups.size === 0) return true;
    if (groups.has(groupKey(r))) return true;
    return customs.some((c) => c.patterns.some((p) => globMatch(p, r.name)));
  });
  const byIndex = (a: TableRow, b: TableRow) => a.index - b.index;
  const cmp: Record<SortKey, (a: TableRow, b: TableRow) => number> = {
    order: byIndex,
    name: (a, b) => lower(a.name).localeCompare(lower(b.name)) || byIndex(a, b),
    group: (a, b) =>
      Number(a.group === null) - Number(b.group === null) ||
      (a.group ?? "").localeCompare(b.group ?? "") ||
      byIndex(a, b),
    flagged: (a, b) => Number(!a.flag) - Number(!b.flag) || byIndex(a, b),
  };
  return out.sort(cmp[f.sort]);
}

// --- Route & authentication ----------------------------------------------------------------

export type Hop = {
  step: number;
  from: string | null;
  by: string | null;
  with: string | null;
  date: string | null;
  delay: string | null;
};

/** Hops in travel order: the sender's first hop first (the engine numbers from the recipient). */
export function routeHops(received: readonly ReceivedHop[]): Hop[] {
  return [...received]
    .sort((a, b) => b.hop - a.hop)
    .map((h, i) => ({
      step: i + 1,
      from: h.from ?? null,
      by: h.by ?? null,
      with: h.with ?? null,
      date: h.date ?? null,
      delay: h.delay_s === null || h.delay_s === undefined ? null : formatDuration(h.delay_s),
    }));
}

export type AuthKey = "spf" | "dkim" | "dmarc" | "arc";
export type AuthCheck = { key: AuthKey; label: string; status: AuthStatus; tone: Tone };

const AUTH_KEYS: readonly AuthKey[] = ["spf", "dkim", "dmarc", "arc"];
const BAD: readonly AuthStatus[] = ["fail", "softfail", "permerror"];

function authTone(s: AuthStatus): Tone {
  if (s === "pass") return "verified";
  return BAD.includes(s) ? "risk" : "caution";
}

export function authChecks(auth: AuthResults | null | undefined): AuthCheck[] | null {
  if (!auth) return null;
  return AUTH_KEYS.map((key) => ({
    key,
    label: key.toUpperCase(),
    status: auth[key],
    tone: authTone(auth[key]),
  }));
}

/** Headers in which receiving servers report their own checks. */
export function authHeaders(rows: readonly HeaderField[]): HeaderField[] {
  return fieldsNamed(rows, "authentication-results", "received-spf", "arc-authentication-results");
}

// --- What to look for ----------------------------------------------------------------------

export type LookForItem = { id: string; tone: Tone; expect: string; result: string };

function domainOf(value: string | null): string | null {
  if (value === null) return null;
  const all = [...value.matchAll(/@([A-Za-z0-9.-]+)/g)];
  const d = all[all.length - 1]?.[1];
  return d ? lower(d).replace(/\.$/, "") : null;
}

/** "SPF and DMARC fail, DKIM none". */
function authSummary(checks: readonly AuthCheck[]): string {
  const byStatus = new Map<AuthStatus, string[]>();
  for (const c of checks) {
    if (c.status !== "pass") byStatus.set(c.status, [...(byStatus.get(c.status) ?? []), c.label]);
  }
  return [...byStatus]
    .map(([status, labels]) => `${labels.join(" and ")} ${t.authStatus[status]}`)
    .join(", ");
}

/** Reverse-DNS name in "from helo (rdns [ip])"; null when it says "unknown" or has none. */
function rdnsOf(received: string): string | null {
  const inner = /^\s*from\s+\S+\s+\(([^)]*)\)/i.exec(received)?.[1];
  const name = inner?.split(/[\s[]/)[0] ?? "";
  return name.includes(".") && lower(name) !== "unknown" ? name : null;
}

/** The checklist an analyst runs over headers, each with what this message shows. */
export function lookFor(
  rows: readonly HeaderField[],
  received: readonly ReceivedHop[],
  auth: AuthResults | null | undefined,
  scanner: ScannerSummary,
): LookForItem[] {
  const items: LookForItem[] = [];

  const from = domainOf(first(rows, "from"));
  if (from !== null) {
    const domains = new Set(
      [from, domainOf(first(rows, "reply-to")), domainOf(first(rows, "return-path"))].filter(
        (d): d is string => d !== null,
      ),
    );
    items.push({
      id: "domains",
      tone: domains.size > 1 ? "risk" : "verified",
      expect: t.lookForDomains,
      result: t.domains(domains.size),
    });
  }

  const checks = authChecks(auth)?.filter((c) => c.key !== "arc") ?? null;
  if (checks === null) {
    items.push({ id: "auth", tone: "caution", expect: t.lookForAuth, result: t.notChecked });
  } else {
    const failing = checks.filter((c) => c.status !== "pass");
    items.push({
      id: "auth",
      tone: failing.some((c) => c.tone === "risk")
        ? "risk"
        : failing.length > 0
          ? "caution"
          : "verified",
      expect: t.lookForAuth,
      result: failing.length === 0 ? t.allPass : authSummary(failing),
    });
  }

  const receivedValues = fieldsNamed(rows, "received");
  const oldest = receivedValues[receivedValues.length - 1];
  if (oldest) {
    const rdns = rdnsOf(oldest.value);
    items.push({
      id: "rdns",
      tone: rdns === null ? "caution" : "verified",
      expect: t.lookForRdns,
      result: rdns === null ? t.none : short(rdns, 40),
    });
  }

  const date = parseDate(first(rows, "date"));
  const firstHop = [...received].sort((a, b) => b.hop - a.hop)[0];
  const hopDate = parseDate(firstHop?.date_utc ?? firstHop?.date);
  if (date !== null && hopDate !== null) {
    const diff = Math.abs(hopDate - date) / 1000;
    items.push({
      id: "date",
      tone: diff <= 300 ? "verified" : "caution",
      expect: t.lookForDate,
      result: t.apart(formatDuration(diff)),
    });
  }

  items.push({
    id: "scanners",
    tone: scanner.verdict !== null ? "risk" : scanner.present ? "verified" : "neutral",
    expect: t.lookForScanners,
    result: scanner.verdict ?? (scanner.present ? t.notFlagged : t.noScanners),
  });
  return items;
}
