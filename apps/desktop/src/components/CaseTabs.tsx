import { Link } from "@tanstack/react-router";
import { strings } from "@/lib/strings";

export type CaseTab = {
  to: "/case/$id/body" | "/case/$id/headers" | "/case/$id/attachments" | "/case/$id/iocs";
  label: string;
  /** Number of items; omitted until the report is loaded. */
  count?: number | undefined;
  /** Red dot: something in this tab needs attention. */
  alert?: boolean | undefined;
};

type CaseTabsProps = { id: string; tabs: readonly CaseTab[] };

/** The four case sections as navigation tabs with counts and a red dot. */
export function CaseTabs({ id, tabs }: CaseTabsProps) {
  return (
    <nav aria-label={strings.nav.caseSections}>
      <ul className="flex">
        {tabs.map(({ to, label, count, alert }) => (
          <li key={to}>
            <Link
              to={to}
              params={{ id }}
              className="flex min-h-11 items-center gap-2 border-transparent border-b-2 px-4 text-muted-foreground hover:text-foreground data-[status=active]:border-primary data-[status=active]:font-medium data-[status=active]:text-foreground"
            >
              {label}
              {count === undefined ? null : (
                <span className="text-muted-foreground text-xs">{count}</span>
              )}
              {alert ? (
                <span
                  role="img"
                  aria-label={strings.tabs.needsAttention}
                  className="size-2 rounded-full bg-destructive"
                />
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
