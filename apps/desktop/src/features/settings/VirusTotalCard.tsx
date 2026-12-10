import { SecurityNotice } from "@/components/SecurityNotice";
import { Button } from "@/components/ui/button";
import { VT_WARNING } from "@/lib/notices";
import { strings } from "@/lib/strings";
import { SecretField } from "./SecretField";
import { SwitchRow } from "./SwitchRow";
import { vtKeySchema } from "./schemas";

const t = strings.settings.vt;

type VirusTotalCardProps = {
  keyHint: string | null;
  autoHash: boolean;
  autoDomain: boolean;
  ready: boolean;
  onSaveKey: (key: string) => Promise<unknown>;
  onRemoveKey: () => void;
  onAuto: (field: "reputation_auto_hash" | "reputation_auto_domain", on: boolean) => void;
};

/** VirusTotal: warning, write-only key, automatic lookup toggles. */
export function VirusTotalCard(p: VirusTotalCardProps) {
  return (
    <div className="grid gap-4">
      <h4 className="font-medium">{t.title}</h4>
      <SecurityNotice title={t.title}>{VT_WARNING}</SecurityNotice>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 text-sm">
        <span>{p.keyHint ? t.keyStored(p.keyHint) : t.noKey}</span>
        {p.keyHint ? (
          <Button variant="outline" onClick={p.onRemoveKey}>
            {t.removeKey}
          </Button>
        ) : null}
      </div>
      <SecretField
        id="vt-key"
        label={t.keyLabel}
        hint={t.keyHint}
        placeholder={t.keyPlaceholder}
        submitLabel={t.saveKey}
        schema={vtKeySchema}
        onSubmit={p.onSaveKey}
      />
      <div className="grid gap-1">
        <SwitchRow
          label={t.autoHash}
          checked={p.autoHash}
          disabled={!p.ready}
          onChange={(on) => p.onAuto("reputation_auto_hash", on)}
        />
        <SwitchRow
          label={t.autoDomain}
          checked={p.autoDomain}
          disabled={!p.ready}
          onChange={(on) => p.onAuto("reputation_auto_domain", on)}
        />
        <p className="text-muted-foreground text-xs">{t.autoHint}</p>
      </div>
    </div>
  );
}
