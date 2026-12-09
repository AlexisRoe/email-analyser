import { Link } from "@tanstack/react-router";
import { LoaderCircle } from "lucide-react";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { CaseRow, Tone } from "./cases";

const DOT: Record<Tone, string> = {
  risk: "bg-risk",
  caution: "bg-caution",
  verified: "bg-verified",
  neutral: "bg-muted-foreground",
};
const TEXT: Record<Tone, string> = {
  risk: "text-risk",
  caution: "text-caution",
  verified: "text-verified",
  neutral: "text-muted-foreground",
};

type CaseListProps = {
  rows: readonly CaseRow[];
  /** Cases stored before filtering; picks the empty-state text. */
  total: number;
};

/** Recent cases with verdict chip and date. Subjects are email text: JSX text only. */
export function CaseList({ rows, total }: CaseListProps) {
  if (rows.length === 0) {
    return (
      <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
        {total === 0 ? strings.inbox.empty : strings.inbox.noMatch}
      </p>
    );
  }
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card">
      {rows.map((row) => (
        <li key={row.id}>
          <Link
            to="/case/$id/body"
            params={{ id: row.id }}
            className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-accent focus-visible:bg-accent"
          >
            <span
              aria-hidden="true"
              className={cn("size-2.5 shrink-0 rounded-full", DOT[row.tone])}
            />
            <span className="min-w-0 flex-1 truncate font-medium">{row.title}</span>
            <Status row={row} />
            {row.labels.map((name) => (
              <span key={name} className="rounded-full border px-2 py-0.5 text-xs">
                {name}
              </span>
            ))}
            <span className="text-muted-foreground text-sm">{row.dateText}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Status({ row }: { row: CaseRow }) {
  if (row.status === "analysing") {
    return (
      <span className="flex items-center gap-1 text-muted-foreground text-sm">
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        {strings.inbox.analysing}
      </span>
    );
  }
  if (row.status === "failed") {
    return <span className="text-destructive text-sm">{strings.inbox.analysisFailed}</span>;
  }
  return <span className={cn("text-sm", TEXT[row.tone])}>{row.verdictLabel}</span>;
}
