import { toRow } from "@/features/inbox/cases";
import { useMessages } from "@/ipc/queries";

const RECENT = 5;

/** First cases of the list (same order as the inbox) for the menu; `rows` is `null` while loading. */
export function useRecentCases() {
  const messages = useMessages();
  const all = messages.data ?? [];
  const now = new Date();
  // An error counts as empty, like the inbox (the list command may not exist yet).
  const rows = messages.isPending ? null : all.slice(0, RECENT).map((c) => toRow(c, now));
  return { rows, total: all.length };
}
