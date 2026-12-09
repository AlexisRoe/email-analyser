import { useState } from "react";
import { toast } from "sonner";
import type { HexRow } from "@/ipc/bindings";
import {
  CommandError,
  HEX_PAGE_ROWS,
  useHex,
  useReport,
  useSafeBody,
  useSaveAttachmentZip,
} from "@/ipc/queries";
import { strings } from "@/lib/strings";
import { type AttachmentCard, attachmentCards, attachmentLookFor } from "./attachments-model";
import { type BodyFinding, buildBodyModel } from "./body-model";
import { copyDefanged } from "./copy-defanged";

export type { HexRow };

const t = strings.attachments;

/** Mirrors `ZIP_PASSWORD` in `src-tauri/src/commands/investigate.rs`. */
export const ZIP_PASSWORD = "infected";

const ROW_BYTES = 16;

type HexTarget = { id: string; name: string; size: number };

export type HexView = {
  open: boolean;
  name: string;
  rows: readonly HexRow[];
  /** 0-based. */
  page: number;
  pages: number;
  /** Bytes on this page: first and last offset (1-based for display) and the blob size. */
  from: number;
  to: number;
  total: number;
  loading: boolean;
  error: string | null;
  setPage: (page: number) => void;
  close: () => void;
};

/** Paged hex view of one attachment: one `get_hex` call per page of 256 rows (4 KiB). */
function useHexView(caseId: string) {
  const [target, setTarget] = useState<HexTarget | null>(null);
  const [page, setPageState] = useState(0);
  const hex = useHex(
    {
      id: caseId,
      source: { target: "attachment", id: target?.id ?? "" },
      first_row: page * HEX_PAGE_ROWS,
      rows: HEX_PAGE_ROWS,
    },
    target !== null,
  );
  const total = hex.data?.total_size ?? target?.size ?? 0;
  const pages = Math.max(1, Math.ceil(total / (ROW_BYTES * HEX_PAGE_ROWS)));
  const rows = hex.data?.rows ?? [];
  const first = rows[0]?.offset ?? 0;
  const err = hex.error;
  const view: HexView = {
    open: target !== null,
    name: target?.name ?? "",
    rows,
    page,
    pages,
    from: rows.length > 0 ? first + 1 : 0,
    to: Math.min(total, first + rows.length * ROW_BYTES),
    total,
    loading: hex.isPending || hex.isPlaceholderData,
    error:
      err === null
        ? null
        : err instanceof CommandError && err.appError.kind === "not_implemented"
          ? t.hexUnavailable
          : t.hexFailed,
    setPage: (p: number) => setPageState(Math.min(Math.max(0, p), pages - 1)),
    close: () => setTarget(null),
  };
  return {
    view,
    inspect: (c: AttachmentCard) => {
      setPageState(0);
      setTarget({ id: c.id, name: c.name, size: c.size });
    },
  };
}

/** Everything the Attachments tab shows and does for one case. */
export function useAttachmentsTab(id: string) {
  const report = useReport(id);
  const safeBody = useSafeBody(id);
  const save = useSaveAttachmentZip();
  const hex = useHexView(id);
  const [filter, setFilter] = useState<string>("all");
  const [selectedN, setSelectedN] = useState<number | null>(null);

  // Numbering matches the Body tab, which orders by body markers.
  const stored = report.data;
  if (stored === undefined || safeBody.isPending) {
    return { ready: false as const, failed: report.isError };
  }

  const all = buildBodyModel(stored.report, safeBody.data ?? "").findings;
  const findings = all.filter((f) => f.attachmentIndexes.length > 0);
  const cards = attachmentCards(stored.report.document.attachments, findings, stored.reputation);
  const selectedFinding = findings.find((f) => f.n === selectedN) ?? null;
  const shown = filter === "all" ? cards : cards.filter((c) => c.id === filter);

  return {
    ready: true as const,
    failed: false,
    cards: shown,
    chips: cards.map((c) => ({ id: c.id, name: c.name, size: c.sizeText })),
    total: cards.length,
    filter,
    setFilter: (v: string) => {
      if (v === "all" || cards.some((c) => c.id === v)) setFilter(v);
    },
    findings,
    selectedFinding,
    focused: selectedFinding?.attachmentIndexes ?? [],
    select: (f: BodyFinding) => setSelectedN(f.n),
    clearSelection: () => setSelectedN(null),
    /** "Open in Attachments" from the detail card: show the finding's first attachment. */
    showAttachment: () => {
      const index = selectedFinding?.attachmentIndexes[0];
      const card = cards.find((c) => c.index === index);
      if (card) setFilter(card.id);
    },
    lookFor: attachmentLookFor(cards),
    copy: copyDefanged,
    copyHash: (c: AttachmentCard) => copyDefanged(c.sha256, t.hashCopied),
    hex: hex.view,
    inspect: hex.inspect,
    saving: save.isPending ? (save.variables?.attachment ?? null) : null,
    saveZip: (c: AttachmentCard) =>
      save.mutate(
        { id, attachment: c.id },
        {
          onSuccess: (saved) => {
            if (saved) toast.success(t.saved, { description: t.savedHint(ZIP_PASSWORD) });
          },
          onError: (e) =>
            toast.error(
              e instanceof CommandError && e.appError.kind === "not_implemented"
                ? t.saveUnavailable
                : t.saveFailed,
            ),
        },
      ),
  };
}

export type AttachmentsTab = Extract<ReturnType<typeof useAttachmentsTab>, { ready: true }>;
