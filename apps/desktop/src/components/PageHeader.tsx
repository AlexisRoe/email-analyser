import type { ReactNode } from "react";

type PageHeaderProps = { title: string; children?: ReactNode };

/** Page title with optional actions on the right. */
export function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h2 className="font-semibold text-xl">{title}</h2>
      {children}
    </header>
  );
}
