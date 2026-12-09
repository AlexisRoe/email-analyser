import { Monitor, Moon, Sun } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { strings } from "@/lib/strings";
import { THEMES, type Theme } from "@/lib/theme";

const ICONS = { light: Sun, dark: Moon, system: Monitor } as const;

type ThemeToggleProps = { theme: Theme; onChange: (theme: Theme) => void };

/** Light / dark / system switch. */
export function ThemeToggle({ theme, onChange }: ThemeToggleProps) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      value={theme}
      aria-label={strings.theme.label}
      onValueChange={(v) => {
        const next = THEMES.find((t) => t === v);
        if (next) onChange(next);
      }}
    >
      {THEMES.map((t) => {
        const Icon = ICONS[t];
        return (
          <ToggleGroupItem
            key={t}
            value={t}
            aria-label={strings.theme[t]}
            className="min-h-11 min-w-11"
          >
            <Icon aria-hidden="true" />
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}
