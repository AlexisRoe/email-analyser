import { NotebookPen } from "lucide-react";
import { CaseLabels } from "@/components/CaseLabels";
import { NoteEditor } from "@/components/NoteEditor";
import { NoteList } from "@/components/NoteList";
import { UserVerdictToggle } from "@/components/UserVerdictToggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { Label, Note, UserVerdict } from "@/lib/case-menu";
import { strings } from "@/lib/strings";

const t = strings.notes;

type NotesDrawerProps = {
  userVerdict: UserVerdict | null;
  onUserVerdict: (verdict: UserVerdict | null) => void;
  /** `null` while the report loads. */
  notes: readonly Note[] | null;
  labels: readonly Label[];
  busy: boolean;
  onAdd: (text: string) => Promise<boolean>;
  onDelete: (id: string) => void;
  onLabels: (labels: Label[]) => void;
};

/** Top-bar button (with note count) that opens the case's verdict, notes and labels from the right. */
export function NotesDrawer({
  userVerdict,
  onUserVerdict,
  notes,
  labels,
  busy,
  onAdd,
  onDelete,
  onLabels,
}: NotesDrawerProps) {
  const count = notes?.length ?? 0;
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          className="relative min-h-11 min-w-11"
          aria-label={count > 0 ? t.openWithCount(count) : t.open}
          title={t.title}
        >
          <NotebookPen aria-hidden />
          {count > 0 ? (
            <span
              aria-hidden
              className="absolute top-1 right-1 min-w-4 rounded-full bg-primary px-1 text-[10px] text-primary-foreground leading-4"
            >
              {count}
            </span>
          ) : null}
        </Button>
      </SheetTrigger>
      {/* Floats with an offset from the window edges. */}
      <SheetContent
        side="right"
        className="inset-y-3 right-3 h-auto w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-xl border sm:max-w-lg"
      >
        <SheetHeader className="border-b">
          <SheetTitle>{t.title}</SheetTitle>
          <SheetDescription>{t.hint}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
          <UserVerdictToggle value={userVerdict} onChange={onUserVerdict} />
          <CaseLabels labels={labels} onChange={onLabels} />
          <section aria-labelledby="notes-title" className="flex flex-col gap-4">
            <h3 id="notes-title" className="font-medium text-muted-foreground text-sm">
              {t.heading}
            </h3>
            <NoteEditor busy={busy} onAdd={onAdd} />
            {notes ? (
              <NoteList notes={notes} onDelete={onDelete} />
            ) : (
              <p className="text-muted-foreground text-sm">{t.loading}</p>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
