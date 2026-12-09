import { strings } from "@/lib/strings";

const ITEMS = [
  { label: strings.inbox.legendRisk, swatch: "bg-risk-soft" },
  { label: strings.inbox.legendCaution, swatch: "bg-caution-soft" },
  { label: strings.inbox.legendVerified, swatch: "bg-verified-soft" },
] as const;

/** Explains the highlight colours used in a case. */
export function ColorLegend() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-muted-foreground text-sm">
      <ul aria-label={strings.inbox.legend} className="flex gap-4">
        {ITEMS.map(({ label, swatch }) => (
          <li key={label} className="flex items-center gap-2">
            <span aria-hidden="true" className={`h-3 w-7 rounded-sm ${swatch}`} />
            {label}
          </li>
        ))}
      </ul>
      <span>{strings.inbox.offline}</span>
    </div>
  );
}
