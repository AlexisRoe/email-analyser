import { useVirtualizer, type VirtualItem } from "@tanstack/react-virtual";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { strings } from "@/lib/strings";
import type { HexRow, HexView } from "./use-attachments-tab";

const t = strings.attachments;
const ROW_HEIGHT = 24;

type HexDialogProps = { view: HexView };

/** Read-only byte view of one page (≤ 256 rows); rows come preformatted from the core. */
export function HexDialog({ view: v }: HexDialogProps) {
  return (
    <Dialog open={v.open} onOpenChange={(open) => (open ? undefined : v.close())}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">{t.hexTitle(v.name)}</DialogTitle>
          <DialogDescription>{t.hexHint}</DialogDescription>
        </DialogHeader>
        <HexBody view={v} />
        <nav aria-label={t.hexRows} className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm tabular-nums" aria-live="polite">
            {v.total > 0 ? t.hexRange(v.from, v.to, v.total) : null}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => v.setPage(v.page - 1)}
              disabled={v.page === 0 || v.loading}
            >
              <ChevronLeft aria-hidden="true" />
              {t.hexPrev}
            </Button>
            <span className="text-sm tabular-nums">{t.hexPage(v.page + 1, v.pages)}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => v.setPage(v.page + 1)}
              disabled={v.page >= v.pages - 1 || v.loading}
            >
              {t.hexNext}
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </nav>
      </DialogContent>
    </Dialog>
  );
}

function HexBody({ view: v }: HexDialogProps) {
  if (v.error) return <p role="alert">{v.error}</p>;
  if (v.rows.length === 0) {
    return (
      <p className="text-muted-foreground">
        {v.loading ? t.hexLoading : v.total === 0 ? t.hexEmpty : null}
      </p>
    );
  }
  return <HexRows rows={v.rows} />;
}

/** Only the visible rows are in the DOM. */
function HexRows({ rows }: { rows: readonly HexRow[] }) {
  // TanStack Virtual returns a mutable instance; the compiler must not memoise around it.
  "use no memo";
  const scrollRef = useRef<HTMLDivElement>(null);
  const v = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 16,
    initialRect: { width: 0, height: 480 },
  });
  const items = v.getVirtualItems();
  const a = items[0] as VirtualItem | undefined;
  const z = items[items.length - 1] as VirtualItem | undefined;
  const top = a?.start ?? 0;
  const bottom = z ? v.getTotalSize() - z.end : 0;
  const shown = a && z ? rows.slice(a.index, z.index + 1) : [];

  return (
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 overflow-auto rounded-lg border bg-muted/40 font-mono text-sm"
    >
      <table aria-label={t.hexRows} aria-rowcount={rows.length + 1} className="w-full">
        <thead className="sticky top-0 bg-card text-left text-muted-foreground">
          <tr aria-rowindex={1}>
            <th className="px-3 py-1 font-normal">{t.hexOffset}</th>
            <th className="px-3 py-1 font-normal">{t.hexBytes}</th>
            <th className="px-3 py-1 font-normal">{t.hexAscii}</th>
          </tr>
        </thead>
        <tbody>
          <Spacer height={top} />
          {shown.map((r, k) => (
            <tr key={r.offset} aria-rowindex={(a?.index ?? 0) + k + 2} className="h-6">
              <td className="px-3 text-muted-foreground tabular-nums">
                {r.offset.toString(16).padStart(8, "0")}
              </td>
              <td className="px-3 whitespace-pre">
                <Marked cells={r.hex.split(" ")} row={r} sep=" " />
              </td>
              <td className="px-3 whitespace-pre">
                <Marked cells={[...r.ascii]} row={r} sep="" />
              </td>
            </tr>
          ))}
          <Spacer height={bottom} />
        </tbody>
      </table>
    </div>
  );
}

/** Wraps highlighted byte ranges (file signature) in `<mark>`. Text only. */
function Marked({ cells, row, sep }: { cells: string[]; row: HexRow; sep: string }) {
  const marked = (i: number) => row.highlights.some((h) => i >= h.start && i < h.start + h.len);
  const parts: { text: string; mark: boolean }[] = [];
  cells.forEach((c, i) => {
    const mark = marked(i);
    const last = parts[parts.length - 1];
    const text = i === 0 ? c : `${sep}${c}`;
    if (last && last.mark === mark) last.text += text;
    else parts.push({ text, mark });
  });
  return (
    <>
      {parts.map((p, i) =>
        p.mark ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: parts are positional and never reorder
          <mark key={i} title={t.signature} className="rounded-sm bg-caution-soft text-foreground">
            {p.text}
          </mark>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: parts are positional and never reorder
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

/** Keeps the scroll height of rows outside the window (number from the virtualiser). */
function Spacer({ height }: { height: number }) {
  if (height <= 0) return null;
  return (
    <tr>
      <td colSpan={3} style={{ height, padding: 0 }} />
    </tr>
  );
}
