import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VT_WARNING } from "@/lib/notices";
import { strings } from "@/lib/strings";

const t = strings.iocs;

type VtNoticeDialogProps = { open: boolean; onConfirm: () => void; onCancel: () => void };

/** Shown before the first VirusTotal lookup of the session. */
export function VtNoticeDialog({ open, onConfirm, onCancel }: VtNoticeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? undefined : onCancel())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.vtTitle}</DialogTitle>
          <DialogDescription>{VT_WARNING}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {t.vtCancel}
          </Button>
          <Button onClick={onConfirm}>{t.vtContinue}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
