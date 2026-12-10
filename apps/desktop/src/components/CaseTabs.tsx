import { Link } from "@tanstack/react-router";
import {
  FileText,
  LayoutDashboard,
  ListTree,
  type LucideIcon,
  Paperclip,
  ScanSearch,
} from "lucide-react";
import { strings } from "@/lib/strings";

export type CaseTab = {
  to:
    | "/case/$id/dashboard"
    | "/case/$id/headers"
    | "/case/$id/body"
    | "/case/$id/attachments"
    | "/case/$id/iocs";
  label: string;
  /** Number of items; omitted until the report is loaded. */
  count?: number | undefined;
  /** Red dot: something in this tab needs attention. */
  alert?: boolean | undefined;
};

const ICONS: Record<CaseTab["to"], LucideIcon> = {
  "/case/$id/dashboard": LayoutDashboard,
  "/case/$id/headers": ListTree,
  "/case/$id/body": FileText,
  "/case/$id/attachments": Paperclip,
  "/case/$id/iocs": ScanSearch,
};

/** Top-bar tab link: underlined and bold when current. Shared with `PageNav`. */
export const TAB_LINK =
  "group flex min-h-11 items-center border-transparent border-b-2 px-3 text-muted-foreground hover:text-foreground focus-visible:text-foreground data-[status=active]:border-primary data-[status=active]:font-medium data-[status=active]:text-foreground";

type CaseTabsProps = { id: string; tabs: readonly CaseTab[] };

/**
 * Case sections as icon tabs. The label (and count) unfolds on hover or keyboard focus and stays
 * open on the current tab, which is also underlined. The red dot is always visible.
 */
export function CaseTabs({ id, tabs }: CaseTabsProps) {
  return (
    <nav aria-label={strings.nav.caseSections}>
      <ul className="flex">
        {tabs.map(({ to, label, count, alert }) => {
          const Icon = ICONS[to];
          return (
            <li key={to}>
              <Link to={to} params={{ id }} className={TAB_LINK}>
                <Icon aria-hidden className="size-4 shrink-0" />
                {/* Collapsed via width, not `display`, so the label stays the accessible name. */}
                <span className="flex max-w-0 items-center gap-2 overflow-hidden whitespace-nowrap opacity-0 transition-[max-width,opacity,margin] duration-200 group-hover:ml-2 group-hover:max-w-48 group-hover:opacity-100 group-focus-visible:ml-2 group-focus-visible:max-w-48 group-focus-visible:opacity-100 group-data-[status=active]:ml-2 group-data-[status=active]:max-w-48 group-data-[status=active]:opacity-100 motion-reduce:transition-none">
                  {label}
                  {count === undefined ? null : (
                    <span className="text-muted-foreground text-xs">{count}</span>
                  )}
                </span>
                {alert ? (
                  <span
                    role="img"
                    aria-label={strings.tabs.needsAttention}
                    className="ml-1.5 size-2 shrink-0 rounded-full bg-destructive"
                  />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
