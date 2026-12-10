import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { UserVerdict } from "@/lib/case-menu";
import { strings } from "@/lib/strings";

const t = strings.caseMenu;
const VERDICTS = ["phishing", "spam", "legitimate"] as const;

type UserVerdictToggleProps = {
  value: UserVerdict | null;
  onChange: (verdict: UserVerdict | null) => void;
};

/** The analyst's own verdict; clicking the active one clears it. */
export function UserVerdictToggle({ value, onChange }: UserVerdictToggleProps) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-medium text-muted-foreground text-sm">{t.yourVerdict}</h3>
      <ToggleGroup
        type="single"
        variant="outline"
        value={value ?? ""}
        aria-label={t.yourVerdict}
        onValueChange={(v) => onChange(VERDICTS.find((x) => x === v) ?? null)}
      >
        {VERDICTS.map((v) => (
          <ToggleGroupItem key={v} value={v} className="min-h-11 px-4">
            {t.verdict[v]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </section>
  );
}
