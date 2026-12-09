import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  fetchRawEml,
  useDeleteMessages,
  useExportReport,
  useHeaders,
  useImportMessages,
  useMessages,
  useReanalyse,
  useReport,
  useSetLabels,
  useSetNote,
  useSetUserVerdict,
} from "@/ipc/queries";
import type { CaseMenuData } from "@/lib/case-menu";
import { defangedIocText } from "@/lib/defang";
import { strings } from "@/lib/strings";

const t = strings.caseMenu;

function headerValue(rows: readonly { name: string; value: string }[], name: string): string {
  return rows.find((r) => r.name.toLowerCase() === name)?.value ?? "";
}

function save(bytes: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "message/rfc822" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Everything the case menu shows and does for one case. */
export function useCaseMenu(id: string) {
  const navigate = useNavigate();
  const report = useReport(id);
  const headers = useHeaders(id);
  const messages = useMessages();
  const setVerdict = useSetUserVerdict();
  const setNote = useSetNote();
  const setLabels = useSetLabels();
  const exportReport = useExportReport();
  const reanalyse = useReanalyse();
  const importMessages = useImportMessages();
  const deleteMessages = useDeleteMessages();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const run = async (work: () => Promise<unknown>, ok: string) => {
    try {
      await work();
      toast.success(ok);
    } catch {
      toast.error(t.actionFailed);
    }
  };

  const stored = report.data;
  const rows = headers.data ?? [];
  const summary = messages.data?.find((m) => m.id === id);
  const findings = stored?.report.findings ?? [];
  const doc = stored?.report.document;

  const data: CaseMenuData | null = stored
    ? {
        subject: headerValue(rows, "subject"),
        from: headerValue(rows, "from"),
        to: headerValue(rows, "to"),
        date: headerValue(rows, "date"),
        file: `${id.slice(0, 8)}.eml`,
        size: summary?.size ?? null,
        sha256: id,
        spf: stored.auth?.spf ?? null,
        dkim: stored.auth?.dkim ?? null,
        dmarc: stored.auth?.dmarc ?? null,
        attachments: doc?.attachments.length ?? 0,
        links: doc?.ioc.links.length ?? 0,
        score: stored.score,
        verdict: stored.report.verdict,
        risks: findings.filter((f) => f.severity === "risk").length,
        cautions: findings.filter((f) => f.severity === "caution").length,
        userVerdict: stored.user_verdict ?? null,
        note: stored.note ?? "",
        labels: stored.labels,
      }
    : null;

  return {
    data,
    isLoading: report.isPending,
    confirmingDelete,
    setConfirmingDelete,
    setUserVerdict: (verdict: CaseMenuData["userVerdict"]) => setVerdict.mutate({ id, verdict }),
    saveNote: (note: string) => run(() => setNote.mutateAsync({ id, note }), t.notes),
    setLabels: (labels: CaseMenuData["labels"]) => setLabels.mutate({ id, labels }),
    exportReport: () => run(() => exportReport.mutateAsync({ id, format: "json" }), t.exported),
    copyIocs: async () => {
      if (!doc) return;
      const text = defangedIocText(doc.ioc);
      if (text === "") {
        toast.info(t.nothingToCopy);
        return;
      }
      await run(() => navigator.clipboard.writeText(text), t.copied);
    },
    downloadOriginal: () =>
      run(async () => save(await fetchRawEml(id), `${id.slice(0, 8)}.eml`), t.downloaded),
    runAgain: () => run(() => reanalyse.mutateAsync(id), t.reanalysing),
    openAnother: async () => {
      try {
        const [first] = await importMessages.mutateAsync();
        if (first) await navigate({ to: "/case/$id/body", params: { id: first } });
      } catch {
        toast.error(t.actionFailed);
      }
    },
    deleteCase: async () => {
      try {
        await deleteMessages.mutateAsync({ scope: "messages", ids: [id] });
        setConfirmingDelete(false);
        await navigate({ to: "/" });
      } catch {
        toast.error(t.actionFailed);
      }
    },
  };
}
