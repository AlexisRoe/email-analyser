import { ArrowRight } from "lucide-react";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { LookForItem } from "./headers-model";
import { TONE_DOT, TONE_TEXT } from "./tone";

type LookForProps = { items: readonly LookForItem[]; title?: string };

/** What a clean message would show, and what this one shows. */
export function LookFor({ items, title = strings.headers.lookFor }: LookForProps) {
  return (
    <section aria-labelledby="look-for-title" className="rounded-xl border bg-muted/40 p-6">
      <h3 id="look-for-title" className="font-semibold text-lg">
        {title}
      </h3>
      <ul className="mt-4 flex flex-col gap-4">
        {items.map((i) => (
          <li key={i.id} className="flex gap-3">
            <span
              aria-hidden="true"
              className={cn("mt-2 size-2 shrink-0 rounded-full", TONE_DOT[i.tone])}
            />
            <p>
              {i.expect}{" "}
              <span className={cn("font-semibold", TONE_TEXT[i.tone])}>
                <ArrowRight aria-hidden="true" className="inline size-4" />{" "}
                <span className="sr-only">: </span>
                {i.result}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
