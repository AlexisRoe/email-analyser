import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { BodyFinding, CaseSection } from "./body-model";
import { FindingBadge } from "./FindingBadge";

type FindingDetailProps = {
  finding: BodyFinding;
  onBack: () => void;
  onOpenIn: (section: CaseSection) => void;
  onCopy: (text: string) => void;
};

const SEVERITY_TEXT = { risk: "text-risk", caution: "text-caution", verified: "text-verified" };

/** Detail card: evidence (defanged indicators), why it matters, where to look next. */
export function FindingDetail({ finding: f, onBack, onOpenIn, onCopy }: FindingDetailProps) {
  const t = strings.body;
  return (
    <section aria-labelledby="finding-title">
      <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
        <ArrowLeft aria-hidden="true" />
        {t.allFindings}
      </Button>
      <div className="mt-4 flex items-start gap-3">
        <FindingBadge n={f.n} severity={f.severity} summary={f.summary} />
        <div>
          <p className={cn("font-medium text-sm", SEVERITY_TEXT[f.severity])}>
            {t.severity[f.severity]}
          </p>
          <h3 id="finding-title" className="font-semibold text-lg leading-snug">
            {f.summary}
          </h3>
        </div>
      </div>
      {f.evidence.length > 0 ? (
        <dl aria-label={t.evidence} className="mt-4 divide-y border-y text-sm">
          {f.evidence.map((row) => (
            <div key={`${row.label}:${row.value}`} className="grid grid-cols-[7rem_1fr] gap-3 py-2">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="break-all font-mono">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <p className="mt-4 rounded-lg bg-muted p-4 text-sm">
        <strong>{t.whyItMatters}</strong> {f.why}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {f.openIn ? (
          <Button onClick={() => f.openIn && onOpenIn(f.openIn)}>{t.openIn[f.openIn]}</Button>
        ) : null}
        {f.copyText ? (
          <Button variant="outline" onClick={() => f.copyText && onCopy(f.copyText)}>
            {t.copyDefanged}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
