import { strings } from "./strings";

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

/** "Today 14:02" for today, else "9 Dec 2026"; empty for a missing or invalid date. */
export function formatCaseDate(iso: string | null, now: Date): string {
  if (iso === null) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  if (date.toDateString() === now.toDateString()) {
    return `${strings.inbox.today} ${TIME.format(date)}`;
  }
  return DAY.format(date);
}

/** "812 B" or "14.2 KB". */
export function formatSize(size: number): string {
  return size < 1024 ? `${size} B` : `${(size / 1024).toFixed(1)} KB`;
}

const DATE_TIME = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

/** "2 Dec 2026, 08:14"; null for a missing or invalid date. */
export function formatDateTime(iso: string | null): string | null {
  if (iso === null) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : DATE_TIME.format(date);
}
