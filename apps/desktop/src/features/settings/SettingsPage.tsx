import { PageHeader } from "@/components/PageHeader";
import { SecurityNotice } from "@/components/SecurityNotice";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VT_WARNING } from "@/lib/notices";
import { strings } from "@/lib/strings";

// Stub: Privacy (retention), Integrations (VirusTotal), SIEM export.
export function SettingsPage() {
  return (
    <section>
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
    </section>
  );
}
