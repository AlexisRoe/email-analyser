import { Link } from "@tanstack/react-router";
import type { CaseRow, Tone } from "@/features/inbox/cases";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";

const t = strings.caseMenu;
const DOT: Record<Tone, string> = {
  risk: "bg-risk",
  caution: "bg-caution",
  verified: "bg-verified",
  neutral: "bg-muted-foreground",
};

type RecentCasesProps = {
  /** Newest first; `null` while loading. */
  rows: readonly CaseRow[] | null;
  /** Cases stored in total; shows "Show all cases" when there are more. */
  total: number;
  /** Called when a link is followed, to close the menu. */
  onNavigate: () => void;
};

/** Left side of the menu outside a case. Subjects and senders are email text: JSX text only. */
export function RecentCases({ rows, total, onNavigate }: RecentCasesProps) {
  return (
    <>
      <h2 className="text-muted-foreground text-sm">{t.recent}</h2>
      {rows === null ? (
        <p className="text-muted-foreground text-sm">{t.recentLoading}</p>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed p-6">
          <p className="text-muted-foreground">{t.noCases}</p>
          <Link
            to="/"
            onClick={onNavigate}
            className="font-medium underline underline-offset-4 hover:text-primary"
          >
            {t.openFirst}
          </Link>
        </div>
      ) : (
        <>
          <ul className="divide-y">
            {rows.map((row) => (
              <li key={row.id}>
                <Link
                  to="/case/$id/body"
                  params={{ id: row.id }}
                  onClick={onNavigate}
                  className="flex min-h-14 items-center gap-3 rounded-md px-2 py-2 hover:bg-accent focus-visible:bg-accent"
                >
                  <span
                    aria-hidden="true"
                    className={cn("size-2.5 shrink-0 rounded-full", DOT[row.tone])}
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{row.title}</span>
                    {row.from ? (
                      <span className="truncate font-mono text-muted-foreground text-xs">
                        {row.from}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-muted-foreground text-sm">{row.verdictLabel}</span>
                  <span className="w-24 shrink-0 text-right text-muted-foreground text-sm">
                    {row.dateText}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {total > rows.length ? (
            <Link
              to="/"
              onClick={onNavigate}
              className="self-start text-sm underline underline-offset-4 hover:text-primary"
            >
              {t.allCases} ({total})
            </Link>
          ) : null}
        </>
      )}
    </>
  );
}
