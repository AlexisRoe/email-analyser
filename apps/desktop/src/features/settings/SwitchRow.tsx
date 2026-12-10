import { Switch } from "@/components/ui/switch";

type SwitchRowProps = {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
};

/** A labelled switch on one row. */
export function SwitchRow({ label, checked, disabled, onChange }: SwitchRowProps) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <span className="text-sm">{label}</span>
      <Switch aria-label={label} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  );
}
