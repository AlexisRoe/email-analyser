import { ThemeToggle } from "@/components/ThemeToggle";
import { strings } from "@/lib/strings";
import type { Theme } from "@/lib/theme";
import { SettingsSection } from "./SettingsSection";

type AppearanceSectionProps = { theme: Theme; onChange: (theme: Theme) => void };

export function AppearanceSection({ theme, onChange }: AppearanceSectionProps) {
  return (
    <SettingsSection
      id="appearance"
      title={strings.settings.appearance}
      hint={strings.settings.appearanceHint}
    >
      <ThemeToggle theme={theme} onChange={onChange} />
    </SettingsSection>
  );
}
