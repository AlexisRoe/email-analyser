import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type SettingsSectionProps = { id: string; title: string; hint?: string; children: ReactNode };

/** One titled card of the Settings page; `id` is the anchor of the section nav. */
export function SettingsSection({ id, title, hint, children }: SettingsSectionProps) {
  return (
    <Card id={id} aria-labelledby={`${id}-title`} role="region" className="scroll-mt-4">
      <CardHeader>
        <CardTitle>
          <h3 id={`${id}-title`}>{title}</h3>
        </CardTitle>
        {hint ? <CardDescription>{hint}</CardDescription> : null}
      </CardHeader>
      <CardContent className="grid gap-4">{children}</CardContent>
    </Card>
  );
}
