import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { strings } from "@/lib/strings";

export const MAX_NOTE_CHARS = 10_000;
const t = strings.caseMenu;

type CaseNotesProps = { note: string; onSave: (note: string) => void };

/** Free-text note, saved on demand. Plain text only; the draft is UI state. */
export function CaseNotes({ note, onSave }: CaseNotesProps) {
  const [draft, setDraft] = useState(note);
  const length = [...draft].length;
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-medium text-muted-foreground text-sm">{t.notes}</h3>
      <Textarea
        aria-label={t.notes}
        placeholder={t.notesPlaceholder}
        value={draft}
        onChange={(e) => setDraft([...e.target.value].slice(0, MAX_NOTE_CHARS).join(""))}
      />
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground text-xs">
          {t.notesCount(length, MAX_NOTE_CHARS)}
        </span>
        <Button
          size="sm"
          variant="secondary"
          disabled={draft === note}
          onClick={() => onSave(draft)}
        >
          {t.saveNote}
        </Button>
      </div>
    </section>
  );
}
