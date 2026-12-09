import { Button } from "@/components/ui/button";
import { strings } from "@/lib/strings";

type DemoOfferProps = { onStart: () => void };

/** Shown on an empty case list. */
export function DemoOffer({ onStart }: DemoOfferProps) {
  return (
    <div className="mt-6 flex flex-col items-start gap-2 text-sm text-muted-foreground">
      <p>{strings.inbox.empty}</p>
      <p>{strings.inbox.demoHint}</p>
      <Button variant="outline" onClick={onStart}>
        {strings.inbox.tryDemo}
      </Button>
    </div>
  );
}
