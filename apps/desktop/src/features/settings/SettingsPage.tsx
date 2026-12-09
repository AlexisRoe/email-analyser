import { PageHeader } from "@/components/PageHeader";
import { SecurityNotice } from "@/components/SecurityNotice";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VT_WARNING } from "@/lib/notices";

// Stub: Privacy (retention), Integrations (VirusTotal), SIEM export.
export function SettingsPage() {
  return (
    <section>
      <PageHeader title="Settings" />
      <Card>
        <CardHeader>
          <CardTitle>
            <h3>Integrations</h3>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SecurityNotice title="VirusTotal">{VT_WARNING}</SecurityNotice>
        </CardContent>
      </Card>
    </section>
  );
}
