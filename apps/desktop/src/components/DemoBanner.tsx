import { Button } from "@/components/ui/button";
import { strings } from "@/lib/strings";

type DemoBannerProps = { onExit?: (() => void) | undefined };

/** Always visible while demo data is active. */
export function DemoBanner({ onExit }: DemoBannerProps) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 bg-amber-100 px-4 py-1.5 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100"
    >
      <span>{strings.demo.banner}</span>
      {onExit ? (
        <Button size="sm" variant="outline" onClick={onExit}>
          {strings.demo.exit}
        </Button>
      ) : null}
    </div>
  );
}
