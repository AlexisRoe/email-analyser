import { PageHeader } from "@/components/PageHeader";
import { useDemoMode } from "@/hooks/use-demo-mode";
import { useTheme } from "@/hooks/use-theme";
import { strings } from "@/lib/strings";
import { AboutSection } from "./AboutSection";
import { AppearanceSection } from "./AppearanceSection";
import { DemoCard } from "./DemoCard";
import { EraseSection } from "./EraseSection";
import { HeaderGroupsSection } from "./HeaderGroupsSection";
import { MailProvidersCard } from "./MailProvidersCard";
import { PrivacySection } from "./PrivacySection";
import { SettingsNav } from "./SettingsNav";
import { SettingsSection } from "./SettingsSection";
import { SiemCard } from "./SiemCard";
import { useAbout } from "./use-about";
import { useMailProviders, useSiem, useVirusTotal } from "./use-integrations";
import { useErase, useHeaderGroups, usePrivacy } from "./use-privacy";
import { VirusTotalCard } from "./VirusTotalCard";

const t = strings.settings;

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const vt = useVirusTotal();
  const mail = useMailProviders();
  const siem = useSiem();
  const privacy = usePrivacy();
  const erase = useErase();
  const groups = useHeaderGroups();
  const about = useAbout();
  const demo = useDemoMode();
  return (
    <section className="mx-auto flex max-w-4xl flex-col gap-4">
      <PageHeader title={t.title} />
      <SettingsNav />
      <AppearanceSection theme={theme} onChange={setTheme} />
      <SettingsSection id="integrations" title={t.integrations}>
        <VirusTotalCard
          keyHint={vt.keyHint}
          autoHash={vt.autoHash}
          autoDomain={vt.autoDomain}
          ready={vt.ready}
          onSaveKey={vt.saveKey}
          onRemoveKey={vt.removeKey}
          onAuto={vt.setAuto}
        />
        <hr />
        <MailProvidersCard clientIds={mail.clientIds} onSave={mail.save} />
        <hr />
        {siem.siem ? (
          <SiemCard
            key={JSON.stringify(siem.siem)}
            siem={siem.siem}
            tokenHint={siem.tokenHint}
            previewText={siem.previewText}
            onSave={siem.save}
            onSaveToken={siem.saveToken}
            onTest={siem.test}
            onPreview={siem.preview}
          />
        ) : null}
      </SettingsSection>
      <SettingsSection id="privacy" title={t.privacy.title} hint={t.privacy.hint}>
        {privacy.values ? (
          <PrivacySection
            key={JSON.stringify(privacy.values)}
            values={privacy.values}
            exporting={privacy.exporting}
            onSave={privacy.save}
            onExport={privacy.exportData}
          />
        ) : (
          <p className="text-muted-foreground text-sm">
            {privacy.loadFailed ? t.loadFailed : t.loading}
          </p>
        )}
      </SettingsSection>
      <SettingsSection id="erase" title={t.erase.title} hint={t.erase.hint}>
        <EraseSection
          messages={erase.messages}
          accounts={erase.accounts}
          pending={erase.pending}
          onRequest={erase.request}
          onCancel={erase.cancel}
          onConfirm={erase.confirm}
        />
      </SettingsSection>
      <SettingsSection id="header-groups" title={t.groups.title} hint={t.groups.hint}>
        {groups.groups ? (
          <HeaderGroupsSection
            key={JSON.stringify(groups.groups)}
            groups={groups.groups}
            onSave={groups.save}
          />
        ) : null}
      </SettingsSection>
      <SettingsSection id="demo" title={t.demoTitle}>
        <DemoCard enabled={demo.enabled} locked={demo.locked} onChange={demo.setEnabled} />
      </SettingsSection>
      <SettingsSection id="about" title={t.about.title}>
        <AboutSection info={about} />
      </SettingsSection>
    </section>
  );
}
