import { strings } from "@/lib/strings";
import type { BodyFinding } from "./body-model";
import { FindingBadge } from "./FindingBadge";

type StandsOutProps = { findings: readonly BodyFinding[]; onSelect: (f: BodyFinding) => void };

/** All findings in reading order; each opens its detail card. */
export function StandsOut({ findings, onSelect }: StandsOutProps) {
  const t = strings.body;
  return (
    <section aria-labelledby="stands-out-title">
      <h3 id="stands-out-title" className="font-semibold text-lg">
        {t.standsOut}
      </h3>
      <p className="text-muted-foreground text-sm">
        {findings.length === 0 ? t.nothingStandsOut : t.standsOutCount(findings.length)}
      </p>
      <ol className="mt-4 divide-y border-t">
        {findings.map((f) => (
          <li key={f.n}>
            <button
              type="button"
              onClick={() => onSelect(f)}
              className="flex w-full items-start gap-3 py-3 text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <FindingBadge n={f.n} severity={f.severity} summary={f.summary} />
              <span>
                <span className="block">{f.summary}</span>
                <span className="block text-muted-foreground text-sm">
                  {t.severity[f.severity]} · {f.area}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
