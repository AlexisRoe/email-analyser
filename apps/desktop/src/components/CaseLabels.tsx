import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Label, LabelColor } from "@/lib/case-menu";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";

export const MAX_LABELS = 10;
export const MAX_LABEL_CHARS = 64;
const COLORS: readonly LabelColor[] = [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "gray",
];
const t = strings.caseMenu;

const DOT: Record<LabelColor, string> = {
  red: "bg-label-red",
  orange: "bg-label-orange",
  yellow: "bg-label-yellow",
  green: "bg-label-green",
  blue: "bg-label-blue",
  purple: "bg-label-purple",
  gray: "bg-label-gray",
};

type CaseLabelsProps = { labels: readonly Label[]; onChange: (labels: Label[]) => void };

/** Colour labels: chips with remove buttons and a name + colour form. */
export function CaseLabels({ labels, onChange }: CaseLabelsProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState<LabelColor>("blue");
  const trimmed = name.trim();
  const taken = labels.some((l) => l.name.toLowerCase() === trimmed.toLowerCase());
  const canAdd = trimmed !== "" && !taken && labels.length < MAX_LABELS;
  const add = () => {
    if (!canAdd) return;
    onChange([...labels, { name: trimmed, color }]);
    setName("");
  };
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-medium text-muted-foreground text-sm">{t.labels}</h3>
      {labels.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {labels.map((l) => (
            <li
              key={l.name}
              className="flex items-center gap-2 rounded-full border py-1 ps-3 pe-1 text-sm"
            >
              <span aria-hidden="true" className={cn("size-3 rounded-full", DOT[l.color])} />
              {l.name}
              <Button
                size="icon"
                variant="ghost"
                className="size-8 rounded-full"
                aria-label={t.removeLabel(l.name)}
                onClick={() => onChange(labels.filter((x) => x.name !== l.name))}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Input
          aria-label={t.labelName}
          placeholder={t.labelName}
          maxLength={MAX_LABEL_CHARS}
          className="w-40"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <fieldset className="flex">
          <legend className="sr-only">{t.labelColor}</legend>
          {COLORS.map((c) => (
            <label key={c} className="flex size-11 cursor-pointer items-center justify-center">
              <input
                type="radio"
                name="label-color"
                value={c}
                checked={c === color}
                onChange={() => setColor(c)}
                aria-label={strings.labelColors[c]}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "size-5 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                  DOT[c],
                  c === color && "ring-2 ring-ring ring-offset-2 ring-offset-background",
                )}
              />
            </label>
          ))}
        </fieldset>
        <Button type="submit" variant="secondary" disabled={!canAdd}>
          {t.addLabel}
        </Button>
      </form>
    </section>
  );
}
