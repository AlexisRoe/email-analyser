import { Bold, Code, Heading, Italic, List, ListOrdered, type LucideIcon } from "lucide-react";
import { type KeyboardEvent, useRef, useState } from "react";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { applyFormat, type Format } from "@/lib/markdown-edit";
import { strings } from "@/lib/strings";

export const MAX_NOTE_CHARS = 10_000;
const t = strings.notes;

const TOOLS: readonly [Format, LucideIcon, string][] = [
  ["bold", Bold, t.bold],
  ["italic", Italic, t.italic],
  ["code", Code, t.code],
  ["heading", Heading, t.heading2],
  ["bullet", List, t.bullet],
  ["numbered", ListOrdered, t.numbered],
];

type NoteEditorProps = { busy: boolean; onAdd: (text: string) => Promise<boolean> };

/** Markdown editor for a new note: toolbar, Write/Preview, ⌘B/⌘I, ⌘↵ adds. Draft is UI state. */
export function NoteEditor({ busy, onAdd }: NoteEditorProps) {
  const [draft, setDraft] = useState("");
  const [view, setView] = useState("write");
  const area = useRef<HTMLTextAreaElement>(null);
  const length = [...draft].length;
  const canAdd = draft.trim() !== "" && !busy;

  const set = (value: string) => setDraft([...value].slice(0, MAX_NOTE_CHARS).join(""));
  const format = (f: Format) => {
    const el = area.current;
    if (!el) return;
    const edit = applyFormat(draft, el.selectionStart, el.selectionEnd, f);
    set(edit.value);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(edit.start, edit.end);
    });
  };
  const add = async () => {
    if (canAdd && (await onAdd(draft))) {
      setDraft("");
      setView("write");
    }
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey)) return;
    const key = e.key.toLowerCase();
    if (key === "enter") void add();
    else if (key === "b") format("bold");
    else if (key === "i") format("italic");
    else return;
    e.preventDefault();
  };

  return (
    <Tabs value={view} onValueChange={setView} className="gap-2">
      <div className="flex items-center justify-between gap-2">
        <TabsList variant="line">
          <TabsTrigger value="write">{t.write}</TabsTrigger>
          <TabsTrigger value="preview">{t.preview}</TabsTrigger>
        </TabsList>
        {view === "write" ? (
          <div role="toolbar" aria-label={t.formatting} className="flex">
            {TOOLS.map(([f, Icon, label]) => (
              <Button
                key={f}
                type="button"
                size="icon"
                variant="ghost"
                aria-label={label}
                title={label}
                onClick={() => format(f)}
              >
                <Icon aria-hidden />
              </Button>
            ))}
          </div>
        ) : null}
      </div>
      <TabsContent value="write">
        <Textarea
          ref={area}
          aria-label={t.newNote}
          placeholder={t.placeholder}
          value={draft}
          onChange={(e) => set(e.target.value)}
          onKeyDown={onKeyDown}
          className="min-h-32 font-mono text-sm"
        />
      </TabsContent>
      <TabsContent value="preview" className="min-h-32 rounded-md border p-3">
        {draft.trim() ? (
          <Markdown text={draft} />
        ) : (
          <p className="text-muted-foreground text-sm">{t.nothingToPreview}</p>
        )}
      </TabsContent>
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground text-xs">{t.count(length, MAX_NOTE_CHARS)}</span>
        <Button size="sm" disabled={!canAdd} onClick={() => void add()}>
          {t.add}
        </Button>
      </div>
    </Tabs>
  );
}
