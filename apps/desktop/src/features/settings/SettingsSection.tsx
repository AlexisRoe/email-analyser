import type { ReactNode } from "react";

type SettingsSectionProps = { id: string; title: string; hint?: string; children: ReactNode };

/** Content of one Settings tab. The tab shows the title, so the heading is for screen readers only. */
export function SettingsSection({ id, title, hint, children }: SettingsSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid gap-6">
      <h3 id={`${id}-title`} className="sr-only">
        {title}
      </h3>
      {hint ? <p className="text-muted-foreground text-sm">{hint}</p> : null}
      {children}
    </section>
  );
}
