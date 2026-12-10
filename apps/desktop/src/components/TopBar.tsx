import type { ReactNode } from "react";

type TopBarProps = { logo: ReactNode; badge?: ReactNode; tabs?: ReactNode };

/** Header: logo and optional badge (left), case tabs (right). */
export function TopBar({ logo, badge, tabs }: TopBarProps) {
  return (
    <header className="flex flex-wrap items-center gap-4 border-b px-4">
      {logo}
      {badge}
      {tabs ? <div className="ml-auto flex flex-wrap items-center gap-4">{tabs}</div> : null}
    </header>
  );
}
