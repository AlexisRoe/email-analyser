import type { ReactNode } from "react";

type TopBarProps = { logo: ReactNode; tabs?: ReactNode };

/** Header: logo (left), case tabs (right). */
export function TopBar({ logo, tabs }: TopBarProps) {
  return (
    <header className="flex flex-wrap items-center gap-4 border-b px-4">
      {logo}
      {tabs ? <div className="ml-auto flex flex-wrap items-center gap-4">{tabs}</div> : null}
    </header>
  );
}
