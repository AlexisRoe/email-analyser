import { SubBarTabs } from "@/components/SubBar";
import { TabsTrigger } from "@/components/ui/tabs";
import { strings } from "@/lib/strings";

const t = strings.settings;

export const SECTIONS = [
  ["appearance", t.appearance],
  ["integrations", t.integrations],
  ["privacy", t.privacy.title],
  ["erase", t.erase.title],
  ["header-groups", t.groups.title],
  ["demo", t.demoTitle],
  ["about", t.about.title],
] as const;

/** Tabs for the Settings sections; render inside the page's `<Tabs>`. */
export function SettingsNav() {
  return (
    <SubBarTabs aria-label={t.sections}>
      {SECTIONS.map(([id, label]) => (
        <TabsTrigger key={id} value={id}>
          {label}
        </TabsTrigger>
      ))}
    </SubBarTabs>
  );
}
