import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useRawEml, useReport, useSafeBody } from "@/ipc/queries";
import { strings } from "@/lib/strings";
import {
  type BodyFinding,
  buildBodyModel,
  type CaseSection,
  plainText,
  withHighlights,
} from "./body-model";

export type BodyView = "rendered" | "plain" | "source";

const ROUTES = {
  headers: "/case/$id/headers",
  attachments: "/case/$id/attachments",
  iocs: "/case/$id/iocs",
} as const satisfies Record<CaseSection, string>;

const decoder = new TextDecoder("utf-8", { fatal: false });

/** Everything the Body tab shows and does for one case. */
export function useBody(id: string) {
  const navigate = useNavigate();
  const report = useReport(id);
  const safeBody = useSafeBody(id);
  const [view, setView] = useState<BodyView>("rendered");
  const [selectedN, setSelectedN] = useState<number | null>(null);
  const raw = useRawEml(id, view === "source");

  const html = safeBody.data;
  const model = report.data && html !== undefined ? buildBodyModel(report.data.report, html) : null;
  const selected = model?.findings.find((f) => f.n === selectedN) ?? null;

  return {
    model,
    isLoading: report.isPending || safeBody.isPending,
    failed: report.isError || safeBody.isError,
    view,
    setView: (v: string) => {
      if (v === "rendered" || v === "plain" || v === "source") setView(v);
    },
    frameHtml: model && html !== undefined ? withHighlights(html, model.findings, selectedN) : "",
    plain: view === "plain" && html !== undefined ? plainText(html) : "",
    source: raw.data ? decoder.decode(raw.data) : null,
    sourceFailed: raw.isError,
    selected,
    select: (f: BodyFinding) => setSelectedN(f.n),
    clearSelection: () => setSelectedN(null),
    openIn: (section: CaseSection) => navigate({ to: ROUTES[section], params: { id } }),
    copy: async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        toast.success(strings.body.copied);
      } catch {
        toast.error(strings.body.copyFailed);
      }
    },
  };
}
