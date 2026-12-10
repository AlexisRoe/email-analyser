import { Switch } from "@/components/ui/switch";
import { strings } from "@/lib/strings";

type DemoCardProps = {
  enabled: boolean;
  locked: boolean;
  onChange: (on: boolean) => void;
};

export function DemoCard({ enabled, locked, onChange }: DemoCardProps) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="text-muted-foreground text-sm">
        <p id="demo-description">{strings.settings.demoDescription}</p>
        {locked ? <p>{strings.settings.demoLocked}</p> : null}
      </div>
      <Switch
        aria-label={strings.settings.demoLabel}
        aria-describedby="demo-description"
        checked={enabled}
        disabled={locked}
        onCheckedChange={onChange}
      />
    </div>
  );
}
