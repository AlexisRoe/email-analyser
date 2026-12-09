import { useState } from "react";
import { Button } from "@/components/ui/button";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { Detected, DetectedCard } from "./headers-model";
import { TONE_SOFT, TONE_TEXT } from "./tone";

const t = strings.headers;

type DetectedPanelProps = { detected: Detected };

/** Cards for the tracked header groups found in the message; the rest listed below. */
export function DetectedPanel({ detected }: DetectedPanelProps) {
  return (
    <section aria-labelledby="detected-title" className="rounded-xl border bg-card p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="detected-title" className="font-semibold text-lg">
          {t.detectedTitle}
        </h3>
        <p className="text-muted-foreground text-sm">{t.trackedHint}</p>
      </div>
      {detected.cards.length === 0 ? (
        <p className="mt-4 text-muted-foreground">{t.nothingDetected}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-4">
          {detected.cards.map((card) => (
            <li key={card.id}>
              <Card card={card} />
            </li>
          ))}
        </ul>
      )}
      {detected.notFound.length > 0 ? (
        <p className="mt-4 text-muted-foreground text-sm">
          {t.alsoTracked} {detected.notFound.join(" · ")}
        </p>
      ) : null}
    </section>
  );
}

function Card({ card }: { card: DetectedCard }) {
  const [open, setOpen] = useState(false);
  const n = card.headers.length;
  return (
    <article
      aria-labelledby={`card-${card.id}`}
      className={cn("rounded-xl p-5", TONE_SOFT[card.tone])}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className={cn("font-medium text-sm", TONE_TEXT[card.tone])}>{card.kicker}</p>
          <h4 id={`card-${card.id}`} className="font-semibold">
            {card.title}
          </h4>
          <p className="mt-1">{card.description}</p>
        </div>
        <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? t.hideHeaders(n) : t.showHeaders(n)}
        </Button>
      </div>
      {card.chips.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {card.chips.map((c) => (
            <li
              key={`${c.name}:${c.text}`}
              className="max-w-full wrap-anywhere rounded-md bg-background px-2 py-1 text-sm"
            >
              <span className="font-mono">{c.name}</span> · {c.text}
            </li>
          ))}
        </ul>
      ) : null}
      {open ? (
        <dl className="mt-3 divide-y rounded-md bg-background text-sm">
          {card.headers.map((h, i) => (
            // Duplicate names are legal; position keeps keys unique.
            // biome-ignore lint/suspicious/noArrayIndexKey: headers keep their message order
            <div key={i} className="grid gap-1 p-2 sm:grid-cols-[16rem_1fr] sm:gap-3">
              <dt className="wrap-anywhere font-mono text-muted-foreground">{h.name}</dt>
              <dd className="wrap-anywhere font-mono">{h.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </article>
  );
}
