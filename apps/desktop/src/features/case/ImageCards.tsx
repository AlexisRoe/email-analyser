import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { Checks } from "./IocTables";
import type { ImageRow } from "./iocs-model";
import { TONE_SOFT, TONE_TEXT } from "./tone";

const t = strings.iocs;

type ImageCardsProps = {
  rows: readonly ImageRow[];
  focused: readonly number[];
  flaggedOnly: boolean;
};

/** One card per image. Nothing is rendered or fetched: the preview area is a label only. */
export function ImageCards({ rows, focused, flaggedOnly }: ImageCardsProps) {
  if (rows.length === 0) {
    return (
      <p className="rounded-xl border bg-card p-6 text-muted-foreground">
        {flaggedOnly ? t.nothingFlagged : t.nothing}
      </p>
    );
  }
  return (
    <ul aria-label={t.images} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((img) => (
        <li
          key={img.index}
          aria-label={img.name}
          className={cn(
            "overflow-hidden rounded-xl border bg-card",
            focused.includes(img.index) && "outline-2 outline-ring -outline-offset-2",
          )}
        >
          <div
            className={cn(
              "flex h-28 items-center justify-center p-4 text-center text-sm",
              img.tone === "neutral" ? "bg-muted" : TONE_SOFT[img.tone],
              TONE_TEXT[img.tone],
            )}
          >
            {img.remote ? t.notLoaded : t.notShown}
          </div>
          <div className="flex flex-col gap-1 p-4">
            <p className="wrap-anywhere font-mono">{img.name}</p>
            <p className="text-muted-foreground text-sm">{img.meta}</p>
            <p className="break-all font-mono text-muted-foreground text-xs">{img.source}</p>
            <Checks checks={img.checks} findings={img.findings} />
          </div>
        </li>
      ))}
    </ul>
  );
}
