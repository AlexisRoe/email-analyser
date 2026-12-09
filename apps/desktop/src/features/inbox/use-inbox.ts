import { useNavigate } from "@tanstack/react-router";
import { useAnalysisDoneSync, useImportMessages, useMessages } from "@/ipc/queries";
import { type CaseRow, filterCases, hasFilters, labelNames, toRow } from "./cases";
import { useInboxStore } from "./use-inbox-store";

/** Home page logic: import, case list, filters. */
export function useInbox() {
  useAnalysisDoneSync();
  const navigate = useNavigate();
  const messages = useMessages();
  const importMessages = useImportMessages();
  const { search, verdict, label, date, setFilter, reset } = useInboxStore();
  const filters = { search, verdict, label, date };

  const all = messages.data ?? [];
  const now = new Date();
  const rows: CaseRow[] = filterCases(all, filters, now).map((c) => toRow(c, now));

  const importFiles = () =>
    importMessages.mutate(undefined, {
      onSuccess: (ids) => {
        const [only] = ids;
        if (ids.length === 1 && only !== undefined) {
          void navigate({ to: "/case/$id/body", params: { id: only } });
        }
      },
    });

  return {
    importFiles,
    isImporting: importMessages.isPending,
    importError: importMessages.error?.message ?? null,
    rows,
    totalCases: all.length,
    isLoading: messages.isPending,
    loadError: messages.error?.message ?? null,
    filters,
    filtersActive: hasFilters(filters),
    labels: labelNames(all),
    setFilter,
    resetFilters: reset,
  };
}
