import { SubBar } from "@/components/SubBar";
import { Tabs, TabsContent } from "@/components/ui/tabs";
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
import { SECTIONS, SettingsNav } from "./SettingsNav";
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
    <Tabs defaultValue={SECTIONS[0][0]} className="gap-0">
      <SubBar>
        <SettingsNav />
      </SubBar>
      <h2 className="sr-only">{t.title}</h2>
      <div className="pt-6">
        <TabsContent value="appearance">
          <AppearanceSection theme={theme} onChange={setTheme} />
        </TabsContent>
        <TabsContent value="integrations">
          <SettingsSection id="integrations" title={t.integrations}>
            <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-2 2xl:grid-cols-3">
              <VirusTotalCard
                keyHint={vt.keyHint}
                autoHash={vt.autoHash}
                autoDomain={vt.autoDomain}
                ready={vt.ready}
                onSaveKey={vt.saveKey}
                onRemoveKey={vt.removeKey}
                onAuto={vt.setAuto}
              />
              <MailProvidersCard clientIds={mail.clientIds} onSave={mail.save} />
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
            </div>
          </SettingsSection>
        </TabsContent>
        <TabsContent value="privacy">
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
        </TabsContent>
        <TabsContent value="erase">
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
        </TabsContent>
        <TabsContent value="header-groups">
          <SettingsSection id="header-groups" title={t.groups.title} hint={t.groups.hint}>
            {groups.groups ? (
              <HeaderGroupsSection
                key={JSON.stringify(groups.groups)}
                groups={groups.groups}
                onSave={groups.save}
              />
            ) : null}
          </SettingsSection>
        </TabsContent>
        <TabsContent value="demo">
          <SettingsSection id="demo" title={t.demoTitle}>
            <DemoCard enabled={demo.enabled} locked={demo.locked} onChange={demo.setEnabled} />
          </SettingsSection>
        </TabsContent>
        <TabsContent value="about">
          <SettingsSection id="about" title={t.about.title}>
            <AboutSection info={about} />
          </SettingsSection>
        </TabsContent>
      </div>
    </Tabs>
  );
}
