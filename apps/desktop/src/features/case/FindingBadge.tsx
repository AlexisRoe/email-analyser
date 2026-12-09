import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { Severity } from "./body-model";

/** Soft background per severity, for highlighted values and chips. */
export const SEVERITY_SOFT: Record<Severity, string> = {
  risk: "bg-risk-soft",
  caution: "bg-caution-soft",
  verified: "bg-verified-soft",
};

const STRONG: Record<Severity, string> = {
  risk: "bg-risk text-white",
  caution: "bg-caution text-black",
  verified: "bg-verified text-white",
};

type FindingBadgeProps = {
  n: number;
  severity: Severity;
  summary: string;
  onSelect?: () => void;
};

/** Numbered circle; a button when `onSelect` is given. */
export function FindingBadge({ n, severity, summary, onSelect }: FindingBadgeProps) {
  const className = cn(
    "inline-flex size-5 shrink-0 items-center justify-center rounded-full font-semibold text-[11px] tabular-nums",
    STRONG[severity],
  );
  if (!onSelect) {
    return (
      <span aria-hidden="true" className={className}>
        {n}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={strings.body.finding(n, summary)}
      className={cn(className, "focus-visible:outline-2 focus-visible:outline-ring")}
    >
      {n}
    </button>
  );
}
