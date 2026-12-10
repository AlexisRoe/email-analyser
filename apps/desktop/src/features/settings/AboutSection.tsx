import { strings } from "@/lib/strings";

const t = strings.settings.about;

type AboutSectionProps = {
  info: { app_version: string; engine_version: string; rules_version: number } | null;
};

export function AboutSection({ info }: AboutSectionProps) {
  return (
    <div className="grid gap-3 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
        <dt className="text-muted-foreground">{t.app}</dt>
        <dd>{info?.app_version ?? "…"}</dd>
        <dt className="text-muted-foreground">{t.engine}</dt>
        <dd>{info?.engine_version ?? "…"}</dd>
        <dt className="text-muted-foreground">{t.rules}</dt>
        <dd>{info?.rules_version ?? "…"}</dd>
      </dl>
      <p className="text-muted-foreground">{t.local}</p>
    </div>
  );
}
