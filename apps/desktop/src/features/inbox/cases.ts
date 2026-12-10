import type { MessageSummary_Serialize, Status } from "@/ipc/bindings";
import { formatCaseDate } from "@/lib/format";
import { strings } from "@/lib/strings";

export type Tone = "risk" | "caution" | "verified" | "neutral";
export type VerdictFilter = "all" | "risk" | "caution" | "verified";
export type DateFilter = "any" | "today" | "7d" | "30d";
export const ANY_LABEL = "__any__";

export type Filters = {
  search: string;
  verdict: VerdictFilter;
  label: string;
  date: DateFilter;
};

export const NO_FILTERS: Filters = { search: "", verdict: "all", label: ANY_LABEL, date: "any" };

export type CaseRow = {
  id: string;
  /** Plain text from the email; render as JSX text only. */
  title: string;
  /** Sender as written in the email; plain text. */
  from: string;
  tone: Tone;
  verdictLabel: string;
  status: Status;
  dateText: string;
  labels: string[];
};

/** Analyst's verdict wins over the computed one. */
export function toneOf(c: MessageSummary_Serialize): { tone: Tone; label: string } {
  const v = strings.inbox.verdict;
  switch (c.user_verdict) {
    case "phishing":
      return { tone: "risk", label: v.phishing };
    case "spam":
      return { tone: "caution", label: v.spam };
    case "legitimate":
      return { tone: "verified", label: v.clean };
    default:
      break;
  }
  switch (c.verdict) {
    case "phishing":
      return { tone: "risk", label: v.phishing };
    case "malicious":
      return { tone: "risk", label: v.malicious };
    case "suspicious":
      return { tone: "caution", label: v.suspicious };
    case "clean":
      return { tone: "verified", label: v.clean };
    default:
      return { tone: "neutral", label: v.unknown };
  }
}

export function toRow(c: MessageSummary_Serialize, now: Date): CaseRow {
  const { tone, label } = toneOf(c);
  return {
    id: c.id,
    title: c.subject?.trim() || strings.inbox.noSubject,
    from: c.from?.trim() ?? "",
    tone,
    verdictLabel: label,
    status: c.status,
    dateText: formatCaseDate(c.date, now),
    labels: c.labels.map((l) => l.name),
  };
}

const DAY_MS = 86_400_000;

function matchesDate(iso: string | null, filter: DateFilter, now: Date): boolean {
  if (filter === "any") return true;
  if (iso === null) return false;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  if (filter === "today") return new Date(t).toDateString() === now.toDateString();
  return t >= now.getTime() - (filter === "7d" ? 7 : 30) * DAY_MS;
}

/** Client-side filter over the (indexed, metadata-only) list. */
export function filterCases(
  cases: readonly MessageSummary_Serialize[],
  f: Filters,
  now: Date,
): MessageSummary_Serialize[] {
  const q = f.search.trim().toLowerCase();
  return cases.filter((c) => {
    if (f.verdict !== "all" && toneOf(c).tone !== f.verdict) return false;
    if (f.label !== ANY_LABEL && !c.labels.some((l) => l.name === f.label)) return false;
    if (!matchesDate(c.date, f.date, now)) return false;
    if (q === "") return true;
    return `${c.subject ?? ""}\n${c.from ?? ""}`.toLowerCase().includes(q);
  });
}

/** Distinct label names, sorted. */
export function labelNames(cases: readonly MessageSummary_Serialize[]): string[] {
  return [...new Set(cases.flatMap((c) => c.labels.map((l) => l.name)))].sort();
}

export function hasFilters(f: Filters): boolean {
  return f.search.trim() !== "" || f.verdict !== "all" || f.label !== ANY_LABEL || f.date !== "any";
}
