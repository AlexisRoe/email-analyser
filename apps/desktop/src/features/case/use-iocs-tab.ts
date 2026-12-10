import { useState } from "react";
import { toast } from "sonner";
import { CommandError, useCheckUrl, useHeaders, useReport, useSafeBody } from "@/ipc/queries";
import { defangedIocText } from "@/lib/defang";
import { strings } from "@/lib/strings";
import { type BodyFinding, buildBodyModel } from "./body-model";
import { copyDefanged } from "./copy-defanged";
import type { HeaderField, Tone } from "./headers-model";
import {
  findingsFor,
  IOC_VIEWS,
  type IocView,
  iocLookFor,
  iocModel,
  isFlagged,
  type LinkRow,
  VIEW_KIND,
} from "./iocs-model";
import { useVtNoticeStore } from "./use-vt-notice-store";

const t = strings.iocs;

const VIEW_TITLE: Record<IocView, string> = {
  links: t.links,
  domains: t.domains,
  ips: t.ips,
  images: t.images,
};

function checkError(e: Error): string {
  if (!(e instanceof CommandError)) return t.vtFailed;
  if (e.appError.kind === "not_implemented") return t.vtUnavailable;
  return e.appError.kind === "locked" ? t.vtNoKey : t.vtFailed;
}

/** Everything the IOCs tab shows and does for one case. */
export function useIocsTab(id: string) {
  const report = useReport(id);
  const headers = useHeaders(id);
  const safeBody = useSafeBody(id);
  const checkUrl = useCheckUrl();
  const acknowledged = useVtNoticeStore((s) => s.acknowledged);
  const acknowledge = useVtNoticeStore((s) => s.acknowledge);
  const [view, setView] = useState<IocView>("links");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [selectedN, setSelectedN] = useState<number | null>(null);
  const [pendingLink, setPendingLink] = useState<number | null>(null);

  // Numbering matches the Body tab, which orders by body markers.
  const stored = report.data;
  const rows: HeaderField[] | undefined = headers.data?.map((h) => ({
    name: h.name,
    value: h.value,
    group: h.group ?? null,
    flag: h.flag ?? null,
  }));
  if (stored === undefined || rows === undefined || safeBody.isPending) {
    return { ready: false as const, failed: report.isError || headers.isError };
  }

  const all = buildBodyModel(stored.report, safeBody.data ?? "").findings;
  const ctx = {
    iocs: stored.report.document.ioc,
    headers: rows,
    auth: stored.auth,
    findings: all,
    reputation: stored.reputation,
  };
  const model = iocModel(ctx);
  const findings = findingsFor(view, all);
  const selectedFinding = findings.find((f) => f.n === selectedN) ?? null;
  const keep = <T extends { tone: Tone }>(list: T[]) =>
    flaggedOnly ? list.filter(isFlagged) : list;

  const runCheck = (index: number) =>
    checkUrl.mutate({ id, linkIndex: index }, { onError: (e) => toast.error(checkError(e)) });

  return {
    ready: true as const,
    failed: false,
    view,
    setView: (v: string) => {
      const next = IOC_VIEWS.find((x) => x === v);
      if (next) {
        setView(next);
        setSelectedN(null);
      }
    },
    viewTitle: VIEW_TITLE[view],
    counts: {
      links: model.links.length,
      domains: model.domains.length,
      ips: model.ips.length,
      images: model.images.length,
    },
    links: keep(model.links),
    domains: keep(model.domains),
    ips: keep(model.ips),
    images: keep(model.images),
    flaggedOnly,
    toggleFlaggedOnly: () => setFlaggedOnly((f) => !f),
    copyAll: () => copyDefanged(defangedIocText(stored.report.document.ioc), t.copied),
    findings,
    selectedFinding,
    focused:
      selectedFinding?.iocs.filter((a) => a.ioc === VIEW_KIND[view]).map((a) => a.index) ?? [],
    select: (f: BodyFinding) => setSelectedN(f.n),
    clearSelection: () => setSelectedN(null),
    /** "Open in IOCs" from the detail card: show all rows so the outlined one is visible. */
    showInTable: () => setFlaggedOnly(false),
    copy: copyDefanged,
    lookFor: iocLookFor(view, model, ctx),
    checking: checkUrl.isPending ? (checkUrl.variables?.linkIndex ?? null) : null,
    /** "Check URL": the VirusTotal notice comes first, once per session. */
    checkUrl: (l: LinkRow) => {
      if (!l.checkable) return;
      if (acknowledged) runCheck(l.index);
      else setPendingLink(l.index);
    },
    vtNotice: {
      open: pendingLink !== null,
      confirm: () => {
        acknowledge();
        if (pendingLink !== null) runCheck(pendingLink);
        setPendingLink(null);
      },
      cancel: () => setPendingLink(null),
    },
  };
}

export type IocsTab = Extract<ReturnType<typeof useIocsTab>, { ready: true }>;
