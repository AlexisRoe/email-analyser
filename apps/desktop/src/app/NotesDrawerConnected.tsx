import { NotesDrawer } from "@/components/NotesDrawer";
import { useCaseNotes } from "@/hooks/use-case-notes";

/** Notes drawer wired to one case. Rendered on case routes only. */
export function NotesDrawerConnected({ id }: { id: string }) {
  const n = useCaseNotes(id);
  return (
    <NotesDrawer
      userVerdict={n.userVerdict}
      onUserVerdict={n.setUserVerdict}
      notes={n.notes}
      labels={n.labels}
      busy={n.busy}
      onAdd={n.add}
      onDelete={n.remove}
      onLabels={n.setLabels}
    />
  );
}
