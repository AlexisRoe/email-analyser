import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PROVIDERS, type Provider } from "@/lib/settings";
import { strings } from "@/lib/strings";
import { clientIdSchema } from "./schemas";

const t = strings.settings.mail;

type MailProvidersCardProps = {
  clientIds: Record<Provider, string | null>;
  onSave: (provider: Provider, clientId: string) => Promise<unknown>;
};

/** OAuth client IDs for Gmail and Microsoft (not secrets). */
export function MailProvidersCard({ clientIds, onSave }: MailProvidersCardProps) {
  return (
    <div className="grid gap-4">
      <div>
        <h4 className="font-medium">{t.title}</h4>
        <p className="text-muted-foreground text-sm">{t.hint}</p>
      </div>
      {PROVIDERS.map((p) => (
        <ClientIdForm
          key={`${p}:${clientIds[p] ?? ""}`}
          provider={p}
          value={clientIds[p] ?? ""}
          onSave={(id) => onSave(p, id)}
        />
      ))}
    </div>
  );
}

function ClientIdForm(props: {
  provider: Provider;
  value: string;
  onSave: (clientId: string) => Promise<unknown>;
}) {
  const id = `client-id-${props.provider}`;
  const form = useForm({
    resolver: zodResolver(clientIdSchema),
    defaultValues: { clientId: props.value },
  });
  const error = form.formState.errors.clientId?.message;
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(({ clientId }) => props.onSave(clientId))}
      className="grid gap-2"
    >
      <FormField id={id} label={t[props.provider]} error={error}>
        <div className="flex flex-wrap gap-2">
          <Input
            id={id}
            autoComplete="off"
            spellCheck={false}
            placeholder={t.placeholder}
            aria-invalid={error ? true : undefined}
            className="h-11 min-w-64 flex-1"
            {...form.register("clientId")}
          />
          <Button type="submit" className="h-11">
            {strings.settings.save}
          </Button>
          {props.value ? (
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => props.onSave("")}
            >
              {t.clear}
            </Button>
          ) : null}
        </div>
      </FormField>
    </form>
  );
}
