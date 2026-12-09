import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { strings } from "@/lib/strings";

type DemoCardProps = {
  enabled: boolean;
  locked: boolean;
  onChange: (on: boolean) => void;
};

export function DemoCard({ enabled, locked, onChange }: DemoCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>{strings.settings.demoTitle}</h3>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex items-start justify-between gap-4">
        <div className="text-sm text-muted-foreground">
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
      </CardContent>
    </Card>
  );
}
