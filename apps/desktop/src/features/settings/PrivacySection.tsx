import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RetentionValues } from "@/lib/settings";
import { strings } from "@/lib/strings";
import { RETENTION_FIELDS, retentionSchema } from "./schemas";

const t = strings.settings.privacy;

type PrivacySectionProps = {
  values: RetentionValues;
  exporting: boolean;
  onSave: (values: RetentionValues) => Promise<unknown>;
  onExport: () => void;
};

/** Seven retention classes (incl. auto-lock) and "Export my data". */
export function PrivacySection({ values, exporting, onSave, onExport }: PrivacySectionProps) {
  const form = useForm<RetentionValues>({
    resolver: zodResolver(retentionSchema),
    defaultValues: values,
  });
  const errors = form.formState.errors;
  return (
    <div className="grid gap-6">
      <form noValidate onSubmit={form.handleSubmit(onSave)} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {RETENTION_FIELDS.map((f) => {
            const id = `retention-${f.key}`;
            const range = `${t.range(f.min, f.max)} ${t.units[f.unit]}`;
            return (
              <FormField
                key={f.key}
                id={id}
                label={t.classes[f.key]}
                hint={f.key === "auto_lock_minutes" ? `${range}. ${t.autoLockHint}` : range}
                error={errors[f.key]?.message}
              >
                <Input
                  id={id}
                  type="number"
                  inputMode="numeric"
                  min={f.min}
                  max={f.max}
                  className="h-11"
                  aria-describedby={`${id}-hint`}
                  aria-invalid={errors[f.key] ? true : undefined}
                  {...form.register(f.key, { valueAsNumber: true })}
                />
              </FormField>
            );
          })}
        </div>
        <div>
          <Button type="submit" className="h-11">
            {strings.settings.save}
          </Button>
        </div>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
        <p className="text-muted-foreground text-sm">{t.exportHint}</p>
        <Button variant="outline" className="h-11" disabled={exporting} onClick={onExport}>
          {t.export}
        </Button>
      </div>
    </div>
  );
}
