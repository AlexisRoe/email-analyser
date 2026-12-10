import type { Verdict } from "@/lib/case-menu";
import { cn } from "@/lib/utils";

const R = 28;
const CIRC = 2 * Math.PI * R;

const TONE: Record<Verdict, string> = {
  unknown: "text-muted-foreground",
  clean: "text-label-green",
  suspicious: "text-warning",
  phishing: "text-destructive",
  malicious: "text-destructive",
};

/** Circular 0-100 score; colour follows the verdict. Default 64 px; `className` can resize it. */
export function ScoreRing({
  score,
  verdict,
  label,
  className,
}: {
  score: number;
  verdict: Verdict;
  label: string;
  className?: string;
}) {
  const filled = (Math.min(100, Math.max(0, score)) / 100) * CIRC;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 72 72"
      className={cn("size-16 shrink-0", TONE[verdict], className)}
    >
      <circle cx="36" cy="36" r={R} fill="none" strokeWidth="6" className="stroke-muted" />
      <circle
        cx="36"
        cy="36"
        r={R}
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        stroke="currentColor"
        strokeDasharray={`${filled} ${CIRC}`}
        transform="rotate(-90 36 36)"
      />
      <text x="36" y="42" textAnchor="middle" fontSize="20" fontWeight="600" fill="currentColor">
        {Math.round(score)}
      </text>
    </svg>
  );
}
