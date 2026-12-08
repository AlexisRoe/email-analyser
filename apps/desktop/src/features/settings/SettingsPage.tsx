import { VT_WARNING, WarningBanner } from "../../components/ui/WarningBanner";

// Stub: Privacy (retention), Integrations (VirusTotal), SIEM export.
export function SettingsPage() {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Settings</h2>
      <WarningBanner title="VirusTotal">{VT_WARNING}</WarningBanner>
    </section>
  );
}
