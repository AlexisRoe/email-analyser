import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { strings } from "@/lib/strings";

const t = strings.demo;

type DemoBadgeProps = { onExit?: (() => void) | undefined };

/** Amber "Demo" pill next to the logo, always shown while demo data is active; click for details. */
export function DemoBadge({ onExit }: DemoBadgeProps) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={t.label}
        className="inline-flex min-h-7 items-center rounded-full bg-amber-100 px-2.5 font-medium text-amber-950 text-xs hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-ring dark:bg-amber-950 dark:text-amber-100 dark:hover:bg-amber-900"
      >
        {t.badge}
      </PopoverTrigger>
      <PopoverContent align="start" className="flex flex-col gap-3 text-sm">
        <p>{t.info}</p>
        {onExit ? (
          <Button size="sm" variant="outline" className="self-start" onClick={onExit}>
            {t.exit}
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
