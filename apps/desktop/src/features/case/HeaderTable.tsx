import { useVirtualizer, type VirtualItem } from "@tanstack/react-virtual";
import { useRef } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { TableRow as Row } from "./headers-model";
import { groupDot, TONE_SOFT, TONE_TEXT } from "./tone";

const t = strings.headers;

/** Above this many rows only the visible ones are in the DOM. */
export const VIRTUALISE_ABOVE = 200;
const ROW_ESTIMATE = 52;

type HeaderTableProps = {
  rows: readonly Row[];
  /** Header indexes of the selected finding: outlined. */
  focused: readonly number[];
};

/** Field / value / group / check. Values are text only; flagged cells are tinted. */
export function HeaderTable({ rows, focused }: HeaderTableProps) {
  // TanStack Virtual returns a mutable instance; the compiler must not memoise around it.
  "use no memo";
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtual = rows.length > VIRTUALISE_ABOVE;
  const v = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_ESTIMATE,
    overscan: 10,
    enabled: virtual,
    initialRect: { width: 0, height: 600 },
  });
  const items = virtual ? v.getVirtualItems() : [];
  let shown = rows.map((row, i) => ({ row, i }));
  let top = 0;
  let bottom = 0;
  if (items.length > 0) {
    const a = items[0] as VirtualItem;
    const z = items[items.length - 1] as VirtualItem;
    shown = rows.slice(a.index, z.index + 1).map((row, k) => ({ row, i: a.index + k }));
    top = a.start;
    bottom = v.getTotalSize() - z.end;
  }

  if (rows.length === 0) return <p className="px-6 py-8 text-muted-foreground">{t.noMatch}</p>;
  return (
    <div ref={scrollRef} className={cn(virtual && "max-h-[70vh] overflow-auto")}>
      <Table aria-rowcount={rows.length + 1}>
        <TableHeader className="sticky top-0 z-10 bg-card">
          <TableRow aria-rowindex={1}>
            <TableHead className="w-64 pl-6">{t.field}</TableHead>
            <TableHead>{t.value}</TableHead>
            <TableHead className="w-44">{t.group}</TableHead>
            <TableHead className="w-44 pr-6">{t.check}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {virtual ? <Spacer height={top} /> : null}
          {shown.map(({ row: r, i }) => (
            <TableRow
              key={r.index}
              data-index={i}
              ref={virtual ? v.measureElement : undefined}
              aria-rowindex={i + 2}
              className={cn(
                "align-top",
                focused.includes(r.index) && "bg-accent outline-2 outline-ring -outline-offset-2",
              )}
            >
              <TableCell className="wrap-anywhere pl-6 font-mono whitespace-normal">
                {r.name}
              </TableCell>
              <TableCell className="whitespace-normal">
                <span
                  className={cn(
                    "box-decoration-clone wrap-anywhere rounded px-1 font-mono",
                    r.tone && TONE_SOFT[r.tone],
                  )}
                >
                  {r.value}
                </span>
              </TableCell>
              <TableCell className="whitespace-normal text-muted-foreground">
                {r.group ? (
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn("size-2 rounded-full", groupDot(r.group))}
                    />
                    {r.group}
                  </span>
                ) : null}
              </TableCell>
              <TableCell
                className={cn("pr-6 font-medium whitespace-normal", r.tone && TONE_TEXT[r.tone])}
              >
                {r.flag}
              </TableCell>
            </TableRow>
          ))}
          {virtual ? <Spacer height={bottom} /> : null}
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * Keeps the scroll height of rows outside the window. The one inline `style` in the app:
 * the height is a number from the virtualiser, never email content.
 */
function Spacer({ height }: { height: number }) {
  return (
    <tr>
      <td colSpan={4} style={{ height, padding: 0 }} />
    </tr>
  );
}
