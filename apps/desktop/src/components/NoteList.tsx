import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui/button";
import type { Note } from "@/lib/case-menu";
import { formatDateTime } from "@/lib/format";
import { strings } from "@/lib/strings";

const t = strings.notes;

type NoteListProps = { notes: readonly Note[]; onDelete: (id: string) => void };

/** Saved notes, newest first. About five fit; the rest scroll. Delete asks once inline. */
export function NoteList({ notes, onDelete }: NoteListProps) {
  const [confirming, setConfirming] = useState<string | null>(null);
  if (notes.length === 0) return <p className="text-muted-foreground text-sm">{t.none}</p>;
  return (
    <ol aria-label={t.saved} className="flex max-h-[32rem] flex-col gap-3 overflow-y-auto pe-1">
      {notes.map((note) => (
        <li key={note.id} className="flex flex-col gap-1 rounded-lg border px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <time dateTime={note.created} className="text-muted-foreground text-xs">
              {formatDateTime(note.created) ?? note.created}
            </time>
            {confirming === note.id ? (
              <div className="flex gap-1">
                <Button size="xs" variant="ghost" onClick={() => setConfirming(null)}>
                  {t.cancel}
                </Button>
                <Button
                  size="xs"
                  variant="destructive"
                  onClick={() => {
                    setConfirming(null);
                    onDelete(note.id);
                  }}
                >
                  {t.confirmDelete}
                </Button>
              </div>
            ) : (
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-muted-foreground"
                aria-label={t.delete}
                title={t.delete}
                onClick={() => setConfirming(note.id)}
              >
                <Trash2 aria-hidden />
              </Button>
            )}
          </div>
          <Markdown text={note.text} />
        </li>
      ))}
    </ol>
  );
}
