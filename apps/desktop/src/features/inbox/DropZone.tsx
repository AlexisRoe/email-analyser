import { LoaderCircle, Upload } from "lucide-react";
import { type DragEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { MAX_IMPORT_MB } from "@/lib/sample";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";

type DropZoneProps = { onChoose: () => void; pending: boolean };

/**
 * Drop target and file picker. The UI never reads a dropped file: the core receives the drop
 * (Tauri `DragDrop`) and the picker is the core's dialog. Here the drop is only swallowed so
 * the webview does not navigate to the file.
 */
export function DropZone({ onChoose, pending }: DropZoneProps) {
  const [over, setOver] = useState(false);
  const swallow = (e: DragEvent) => e.preventDefault();
  return (
    <section
      aria-label={strings.inbox.dropTitle}
      aria-busy={pending}
      onDragOver={(e) => {
        swallow(e);
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        swallow(e);
        setOver(false);
      }}
      className={cn(
        "flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-card p-8 text-center",
        over && "border-primary bg-accent",
      )}
    >
      {pending ? (
        <LoaderCircle aria-hidden="true" className="size-8 animate-spin text-primary" />
      ) : (
        <Upload aria-hidden="true" className="size-8 text-primary" />
      )}
      <h3 className="font-semibold text-lg">{strings.inbox.dropTitle}</h3>
      <p className="text-muted-foreground">
        {strings.inbox.dropHint} {MAX_IMPORT_MB} MB
      </p>
      <Button variant="outline" onClick={onChoose} disabled={pending}>
        {pending ? strings.inbox.importing : strings.inbox.chooseFile}
      </Button>
    </section>
  );
}
