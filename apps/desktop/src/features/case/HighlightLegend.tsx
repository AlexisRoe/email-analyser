import { strings } from "@/lib/strings";

const ITEMS = [
  { label: strings.body.severity.risk, swatch: "bg-risk-soft" },
  { label: strings.body.severity.caution, swatch: "bg-caution-soft" },
  { label: strings.body.severity.verified, swatch: "bg-verified-soft" },
] as const;

/** Highlight colours and how to inspect a highlight. */
export function HighlightLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-sm">
      <ul aria-label={strings.body.legend} className="flex gap-4">
        {ITEMS.map(({ label, swatch }) => (
          <li key={label} className="flex items-center gap-2">
            <span aria-hidden="true" className={`h-3 w-6 rounded-sm ${swatch}`} />
            {label}
          </li>
        ))}
      </ul>
      <span>{strings.body.legendHint}</span>
    </div>
  );
}
