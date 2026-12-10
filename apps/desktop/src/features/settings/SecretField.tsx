import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SecretForm = { key: string };

type SecretFieldProps = {
  id: string;
  label: string;
  hint: string;
  placeholder: string;
  submitLabel: string;
  schema: z.ZodType<SecretForm, SecretForm>;
  onSubmit: (secret: string) => Promise<unknown>;
};

/**
 * Write-only secret input: masked, no autofill or spellcheck. The value goes straight to
 * `onSubmit` and the field is cleared afterwards, whether or not storing worked.
 */
export function SecretField(props: SecretFieldProps) {
  const form = useForm<SecretForm>({
    resolver: zodResolver(props.schema),
    defaultValues: { key: "" },
  });
  const error = form.formState.errors.key?.message;
  const submit = form.handleSubmit(async ({ key }) => {
    try {
      await props.onSubmit(key);
    } finally {
      form.reset({ key: "" });
    }
  });
  return (
    <form onSubmit={submit} className="grid gap-2" noValidate>
      <FormField id={props.id} label={props.label} hint={props.hint} error={error}>
        <div className="flex gap-2">
          <Input
            id={props.id}
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder={props.placeholder}
            aria-describedby={`${props.id}-hint`}
            aria-invalid={error ? true : undefined}
            className="h-11"
            {...form.register("key")}
          />
          <Button type="submit" className="h-11" disabled={form.formState.isSubmitting}>
            {props.submitLabel}
          </Button>
        </div>
      </FormField>
    </form>
  );
}
