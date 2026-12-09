import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { strings } from "@/lib/strings";

type TopBarProps = { logo: ReactNode; tabs?: ReactNode; themeToggle: ReactNode };

/** Header: logo (left), case tabs (centre/right), local-analysis badge and theme toggle. */
export function TopBar({ logo, tabs, themeToggle }: TopBarProps) {
  return (
    <header className="flex flex-wrap items-center gap-4 border-b px-4">
      {logo}
      <div className="ml-auto flex flex-wrap items-center gap-4">
        {tabs}
        <Badge variant="secondary">{strings.badge.local}</Badge>
        {themeToggle}
      </div>
    </header>
  );
}
