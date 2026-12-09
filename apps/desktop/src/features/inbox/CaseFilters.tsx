import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { strings } from "@/lib/strings";
import { ANY_LABEL, type DateFilter, type Filters, type VerdictFilter } from "./cases";

type CaseFiltersProps = {
  filters: Filters;
  labels: readonly string[];
  active: boolean;
  onChange: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  onReset: () => void;
};

const f = strings.inbox.filters;
const VERDICTS: readonly { value: VerdictFilter; label: string }[] = [
  { value: "all", label: f.all },
  { value: "risk", label: strings.inbox.legendRisk },
  { value: "caution", label: strings.inbox.legendCaution },
  { value: "verified", label: strings.inbox.legendVerified },
];
const DATES: readonly { value: DateFilter; label: string }[] = [
  { value: "any", label: f.dateAny },
  { value: "today", label: f.dateToday },
  { value: "7d", label: f.date7 },
  { value: "30d", label: f.date30 },
];

/** Search plus verdict, label and date filters. Controlled. */
export function CaseFilters({ filters, labels, active, onChange, onReset }: CaseFiltersProps) {
  return (
    <search aria-label={f.label} className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-56 flex-1">
        <Search
          aria-hidden="true"
          className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label={f.search}
          placeholder={f.searchPlaceholder}
          value={filters.search}
          onChange={(e) => onChange("search", e.target.value)}
          className="h-11 pl-9"
        />
      </div>
      <ToggleGroup
        type="single"
        variant="outline"
        aria-label={f.verdict}
        value={filters.verdict}
        onValueChange={(v) => v && onChange("verdict", v as VerdictFilter)}
      >
        {VERDICTS.map(({ value, label }) => (
          <ToggleGroupItem key={value} value={value} className="min-h-11 min-w-11 px-3">
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Select value={filters.label} onValueChange={(v) => onChange("label", v)}>
        <SelectTrigger aria-label={f.labelField} className="h-11 w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY_LABEL}>{f.labelAny}</SelectItem>
          {labels.map((name) => (
            <SelectItem key={name} value={name}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={filters.date} onValueChange={(v) => onChange("date", v as DateFilter)}>
        <SelectTrigger aria-label={f.date} className="h-11 w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {DATES.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {active ? (
        <Button variant="ghost" onClick={onReset}>
          {f.reset}
        </Button>
      ) : null}
    </search>
  );
}
