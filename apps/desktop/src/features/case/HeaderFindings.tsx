import { strings } from "@/lib/strings";
import type { BodyFinding } from "./body-model";
import { FindingBadge } from "./FindingBadge";

type HeaderFindingsProps = { findings: readonly BodyFinding[]; onSelect: (f: BodyFinding) => void };

/** Findings that point at headers, numbered as on the Body tab. */
export function HeaderFindings({ findings, onSelect }: HeaderFindingsProps) {
  const t = strings.headers;
  return (
    <section aria-labelledby="header-findings-title">
      <h3 id="header-findings-title" className="font-semibold text-lg">
        {t.findingsTitle}
      </h3>
      <p className="text-muted-foreground text-sm">{t.findingsCount(findings.length)}</p>
      {findings.length > 0 ? (
        <ol className="mt-4 divide-y border-t">
          {findings.map((f) => (
            <li key={f.n}>
              <button
                type="button"
                onClick={() => onSelect(f)}
                className="flex min-h-11 w-full items-start gap-3 py-3 text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <FindingBadge n={f.n} severity={f.severity} summary={f.summary} />
                <span>
                  <span className="block">{f.summary}</span>
                  <span className="block text-muted-foreground text-sm">
                    {strings.body.severity[f.severity]} · {f.area}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
