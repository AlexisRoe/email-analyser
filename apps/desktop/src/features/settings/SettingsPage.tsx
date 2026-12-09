import { PageHeader } from "@/components/PageHeader";
import { SecurityNotice } from "@/components/SecurityNotice";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDemoMode } from "@/hooks/use-demo-mode";
import { VT_WARNING } from "@/lib/notices";
import { strings } from "@/lib/strings";
import { DemoCard } from "./DemoCard";

// Stub: Privacy (retention), Integrations (VirusTotal), SIEM export.
export function SettingsPage() {
  const demo = useDemoMode();
  return (
    <section className="flex flex-col gap-4">
      <PageHeader title={strings.settings.title} />
      <Card>
        <CardHeader>
          <CardTitle>
            <h3>{strings.settings.integrations}</h3>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SecurityNotice title="VirusTotal">{VT_WARNING}</SecurityNotice>
        </CardContent>
      </Card>
      <DemoCard enabled={demo.enabled} locked={demo.locked} onChange={demo.setEnabled} />
    </section>
  );
}
