import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { HeaderGroup } from "@/lib/settings";
import { strings } from "@/lib/strings";
import { fromGroupsForm, type HeaderGroupsForm, headerGroupsSchema, toGroupsForm } from "./schemas";

const t = strings.settings.groups;
const MAX_GROUPS = 32;

type HeaderGroupsSectionProps = {
  groups: readonly HeaderGroup[];
  onSave: (groups: HeaderGroup[]) => Promise<unknown>;
};

/** Editor for the tracked header groups shown in the Headers tab. */
export function HeaderGroupsSection({ groups, onSave }: HeaderGroupsSectionProps) {
  const form = useForm<HeaderGroupsForm>({
    resolver: zodResolver(headerGroupsSchema),
    defaultValues: toGroupsForm(groups),
  });
  const list = useFieldArray({ control: form.control, name: "groups" });
  const errors = form.formState.errors.groups;
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((v) => onSave(fromGroupsForm(v)))}
      className="grid gap-4"
    >
      <ul className="grid gap-4">
        {list.fields.map((field, i) => {
          const name = form.getValues(`groups.${i}.name`) || t.newGroup;
          return (
            <li
              key={field.id}
              className="grid gap-2 rounded-md border p-3 sm:grid-cols-[14rem_1fr_auto]"
            >
              <FormField id={`group-${i}-name`} label={t.name} error={errors?.[i]?.name?.message}>
                <Input
                  id={`group-${i}-name`}
                  className="h-11"
                  aria-invalid={errors?.[i]?.name ? true : undefined}
                  {...form.register(`groups.${i}.name`)}
                />
              </FormField>
              <FormField
                id={`group-${i}-headers`}
                label={t.headers}
                error={errors?.[i]?.headers?.message}
              >
                <Textarea
                  id={`group-${i}-headers`}
                  rows={3}
                  spellCheck={false}
                  className="font-mono text-xs"
                  aria-invalid={errors?.[i]?.headers ? true : undefined}
                  {...form.register(`groups.${i}.headers`)}
                />
              </FormField>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 self-end"
                aria-label={t.remove(name)}
                onClick={() => list.remove(i)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          );
        })}
      </ul>
      {errors?.root?.message || errors?.message ? (
        <p role="alert" className="text-destructive text-xs">
          {errors?.root?.message ?? errors?.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={list.fields.length >= MAX_GROUPS}
          onClick={() => list.append({ name: "", headers: "" })}
        >
          <Plus aria-hidden="true" />
          {t.add}
        </Button>
        <Button type="submit" className="h-11">
          {strings.settings.save}
        </Button>
      </div>
    </form>
  );
}
