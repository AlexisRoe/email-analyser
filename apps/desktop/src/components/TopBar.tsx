import type { ReactNode } from "react";

type TopBarProps = { logo: ReactNode; badge?: ReactNode; tabs?: ReactNode; end?: ReactNode };

/** Header: logo and optional badge (left), case tabs and an `end` button (right). */
export function TopBar({ logo, badge, tabs, end }: TopBarProps) {
  return (
    <header className="flex flex-wrap items-center gap-4 border-b px-4">
      {logo}
      {badge}
      {tabs || end ? (
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {tabs}
          {end ? <div className="border-s ps-2">{end}</div> : null}
        </div>
      ) : null}
    </header>
  );
}
