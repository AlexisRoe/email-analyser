import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { BodyFinding } from "./body-model";
import { FindingBadge, SEVERITY_SOFT } from "./FindingBadge";

type HeaderChipsProps = { findings: readonly BodyFinding[]; onSelect: (f: BodyFinding) => void };

/** Findings from headers that the header block does not show (authentication, filters, …). */
export function HeaderChips({ findings, onSelect }: HeaderChipsProps) {
  if (findings.length === 0) return null;
  return (
    <section
      aria-label={strings.body.detectedInHeaders}
      className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4"
    >
      <h3 className="text-muted-foreground text-sm">{strings.body.detectedInHeaders}</h3>
      <ul className="flex flex-wrap gap-2">
        {findings.map((f) => (
          <li key={f.n}>
            <button
              type="button"
              onClick={() => onSelect(f)}
              aria-label={strings.body.finding(f.n, f.summary)}
              className={cn(
                "flex max-w-md items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm hover:ring-2 hover:ring-ring/40 focus-visible:outline-2 focus-visible:outline-ring",
                SEVERITY_SOFT[f.severity],
              )}
            >
              <FindingBadge n={f.n} severity={f.severity} summary={f.summary} />
              <span className="truncate">{f.summary}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
