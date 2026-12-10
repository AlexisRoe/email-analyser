import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { SiemSettings } from "@/lib/settings";
import { strings } from "@/lib/strings";
import { SecretField } from "./SecretField";
import { SwitchRow } from "./SwitchRow";
import { fromSiemForm, type SiemForm, siemSchema, tokenSchema, toSiemForm } from "./schemas";

const t = strings.settings.siem;

type SiemCardProps = {
  siem: SiemSettings;
  tokenHint: string | null;
  previewText: string | null;
  onSave: (siem: SiemSettings) => Promise<unknown>;
  onSaveToken: (token: string) => Promise<unknown>;
  onTest: () => void;
  onPreview: () => void;
};

/** SIEM target, format, privacy options, token, test and preview. */
export function SiemCard(p: SiemCardProps) {
  const form = useForm<SiemForm>({
    resolver: zodResolver(siemSchema),
    defaultValues: toSiemForm(p.siem),
  });
  const kind = useWatch({ control: form.control, name: "kind" });
  const errors = form.formState.errors;
  return (
    <div className="grid gap-4">
      <div>
        <h4 className="font-medium">{t.title}</h4>
        <p className="text-muted-foreground text-sm">{t.hint}</p>
      </div>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={form.handleSubmit((v) => p.onSave(fromSiemForm(v)))}
      >
        <Controller
          control={form.control}
          name="enabled"
          render={({ field }) => (
            <SwitchRow label={t.enabled} checked={field.value} onChange={field.onChange} />
          )}
        />
        <Choice
          label={t.target}
          control={
            <Controller
              control={form.control}
              name="kind"
              render={({ field }) => (
                <Options
                  label={t.target}
                  value={field.value}
                  options={t.targets}
                  onChange={field.onChange}
                />
              )}
            />
          }
        />
        {kind === "file" ? <p className="text-muted-foreground text-sm">{t.fileHint}</p> : null}
        {kind === "syslog" ? (
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <FormField id="siem-host" label={t.host} error={errors.host?.message}>
              <Input
                id="siem-host"
                autoComplete="off"
                spellCheck={false}
                className="h-11"
                aria-invalid={errors.host ? true : undefined}
                {...form.register("host")}
              />
            </FormField>
            <FormField id="siem-port" label={t.port} error={errors.port?.message}>
              <Input
                id="siem-port"
                type="number"
                className="h-11"
                aria-invalid={errors.port ? true : undefined}
                {...form.register("port", { valueAsNumber: true })}
              />
            </FormField>
          </div>
        ) : null}
        {kind === "https" ? (
          <FormField id="siem-url" label={t.url} error={errors.url?.message}>
            <Input
              id="siem-url"
              type="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://"
              className="h-11"
              aria-invalid={errors.url ? true : undefined}
              {...form.register("url")}
            />
          </FormField>
        ) : null}
        <Choice
          label={t.format}
          error={errors.format?.message}
          control={
            <Controller
              control={form.control}
              name="format"
              render={({ field }) => (
                <Options
                  label={t.format}
                  value={field.value}
                  options={t.formats}
                  onChange={field.onChange}
                />
              )}
            />
          }
        />
        <fieldset className="grid gap-1">
          <legend className="mb-1 font-medium text-sm">{t.fields}</legend>
          <p className="text-muted-foreground text-xs">{t.always}</p>
          <Controller
            control={form.control}
            name="indicators"
            render={({ field }) => (
              <SwitchRow label={t.indicators} checked={field.value} onChange={field.onChange} />
            )}
          />
          <Controller
            control={form.control}
            name="senderDomain"
            render={({ field }) => (
              <SwitchRow label={t.senderDomain} checked={field.value} onChange={field.onChange} />
            )}
          />
          <Choice
            label={t.personal}
            control={
              <Controller
                control={form.control}
                name="personal"
                render={({ field }) => (
                  <Options
                    label={t.personal}
                    value={field.value}
                    options={t.personalOptions}
                    onChange={field.onChange}
                  />
                )}
              />
            }
          />
          <p className="text-muted-foreground text-xs">{t.never}</p>
        </fieldset>
        <Controller
          control={form.control}
          name="onReanalysis"
          render={({ field }) => (
            <SwitchRow label={t.onReanalysis} checked={field.value} onChange={field.onChange} />
          )}
        />
        <div>
          <Button type="submit" className="h-11">
            {strings.settings.save}
          </Button>
        </div>
      </form>
      {kind === "https" ? (
        <div className="grid gap-2">
          <p className="text-sm">
            {p.tokenHint ? t.tokenStored(p.tokenHint) : strings.settings.notSet}
          </p>
          <SecretField
            id="siem-token"
            label={t.token}
            hint={t.tokenHint}
            placeholder={t.tokenPlaceholder}
            submitLabel={t.saveToken}
            schema={tokenSchema}
            onSubmit={p.onSaveToken}
          />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="h-11" onClick={p.onTest}>
          {t.test}
        </Button>
        <Button variant="outline" className="h-11" onClick={p.onPreview}>
          {t.preview}
        </Button>
      </div>
      {p.previewText !== null ? (
        <figure className="grid gap-1">
          <figcaption className="font-medium text-sm">{t.previewTitle}</figcaption>
          <pre className="max-h-80 overflow-auto rounded-md bg-muted p-3 font-mono text-xs">
            {p.previewText}
          </pre>
        </figure>
      ) : null}
    </div>
  );
}

function Choice(props: { label: string; error?: string | undefined; control: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <span className="font-medium text-sm">{props.label}</span>
      {props.control}
      {props.error ? (
        <p role="alert" className="text-destructive text-xs">
          {props.error}
        </p>
      ) : null}
    </div>
  );
}

function Options<K extends string>(props: {
  label: string;
  value: K;
  options: Record<K, string>;
  onChange: (value: K) => void;
}) {
  const keys = Object.keys(props.options) as K[];
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      aria-label={props.label}
      value={props.value}
      onValueChange={(v) => {
        const next = keys.find((k) => k === v);
        if (next) props.onChange(next);
      }}
      className="flex-wrap justify-start"
    >
      {keys.map((k) => (
        <ToggleGroupItem key={k} value={k} className="min-h-11 px-3">
          {props.options[k]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
