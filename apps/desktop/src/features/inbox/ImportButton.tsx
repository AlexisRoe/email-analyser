import { FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { strings } from "@/lib/strings";

type ImportButtonProps = { onImport: () => void; pending: boolean };

/** Opens the core's file dialog; the UI never reads the files itself. */
export function ImportButton({ onImport, pending }: ImportButtonProps) {
  return (
    <Button onClick={onImport} disabled={pending}>
      <FileUp aria-hidden="true" />
      {strings.inbox.open}
    </Button>
  );
}
