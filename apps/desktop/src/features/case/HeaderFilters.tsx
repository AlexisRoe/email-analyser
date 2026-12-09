import { Plus, Search, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { SORT_KEYS } from "./headers-model";
import { groupDot } from "./tone";
import type { HeaderTableState } from "./use-headers-tab";

const t = strings.headers;

type HeaderFiltersProps = { state: HeaderTableState };

const CHIP =
  "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm focus-visible:outline-2 focus-visible:outline-ring";

/** Search, sort, "flagged only", group chips and custom filters. Controlled. */
export function HeaderFilters({ state: s }: HeaderFiltersProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search
            aria-hidden="true"
            className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label={t.search}
            placeholder={t.search}
            value={s.search}
            onChange={(e) => s.setSearch(e.target.value)}
            className="h-11 pl-9"
          />
        </div>
        <Select value={s.sort} onValueChange={s.setSort}>
          <SelectTrigger aria-label={t.sort} className="h-11 w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_KEYS.map((k) => (
              <SelectItem key={k} value={k}>
                {t.sortBy[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Toggle
          variant="outline"
          pressed={s.flaggedOnly}
          onPressedChange={s.setFlaggedOnly}
          className="min-h-11 px-4"
        >
          {t.flaggedOnly}
        </Toggle>
      </div>
      <ul aria-label={t.groups} className="flex flex-wrap gap-2">
        <li>
          <button
            type="button"
            aria-pressed={s.selected.length === 0}
            onClick={s.clearSelection}
            className={cn(CHIP, s.selected.length === 0 && "bg-primary text-primary-foreground")}
          >
            {t.allGroups} <span className="tabular-nums opacity-70">{s.total}</span>
          </button>
        </li>
        {s.groups.map((g) => {
          const on = s.selected.includes(g.key);
          return (
            <li key={`g:${g.key}`}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => s.toggle(g.key)}
                className={cn(CHIP, on && "bg-primary text-primary-foreground")}
              >
                <span
                  aria-hidden="true"
                  className={cn("size-2 rounded-full", groupDot(g.key || null))}
                />
                {g.label} <span className="tabular-nums opacity-70">{g.count}</span>
              </button>
            </li>
          );
        })}
        {s.customs.map((c) => {
          const on = s.selected.includes(c.id);
          return (
            <li key={c.id} className="flex items-center">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => s.toggle(c.id)}
                className={cn(
                  CHIP,
                  "rounded-r-none border-dashed font-mono",
                  on && "bg-primary text-primary-foreground",
                )}
              >
                {c.label}
              </button>
              <button
                type="button"
                aria-label={t.customRemove(c.label)}
                onClick={() => s.removeCustom(c.id)}
                className={cn(CHIP, "-ml-px rounded-l-none border-dashed px-3")}
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          );
        })}
        <li>
          <CustomFilterButton onAdd={s.addCustom} />
        </li>
      </ul>
    </div>
  );
}

function CustomFilterButton({ onAdd }: { onAdd: (input: string) => boolean }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const submit = () => {
    if (onAdd(draft)) {
      setDraft("");
      setInvalid(false);
      setOpen(false);
    } else {
      setInvalid(true);
    }
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={cn(CHIP, "border-dashed text-info")}>
          <Plus aria-hidden="true" className="size-4" />
          {t.customFilter}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label htmlFor="custom-filter" className="font-medium text-sm">
            {t.customLabel}
          </label>
          <Input
            id="custom-filter"
            value={draft}
            maxLength={512}
            aria-invalid={invalid}
            aria-describedby="custom-filter-hint"
            onChange={(e) => {
              setDraft(e.target.value);
              setInvalid(false);
            }}
            className="h-11 font-mono"
          />
          <p
            id="custom-filter-hint"
            className={cn("text-sm", invalid ? "text-destructive" : "text-muted-foreground")}
          >
            {invalid ? t.customInvalid : t.customHint}
          </p>
          <Button type="submit">{t.customAdd}</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
