import { toast } from "sonner";
import {
  useAddNote,
  useDeleteNote,
  useReport,
  useSetLabels,
  useSetUserVerdict,
} from "@/ipc/queries";
import type { Label, UserVerdict } from "@/lib/case-menu";
import { strings } from "@/lib/strings";

/** Verdict, notes and labels of one case, for the notes drawer. */
export function useCaseNotes(id: string) {
  const report = useReport(id);
  const addNote = useAddNote();
  const deleteNote = useDeleteNote();
  const setLabels = useSetLabels();
  const setVerdict = useSetUserVerdict();
  const failed = () => toast.error(strings.caseMenu.actionFailed);
  return {
    userVerdict: report.data?.user_verdict ?? null,
    notes: report.data?.notes ?? null,
    labels: report.data?.labels ?? [],
    busy: addNote.isPending,
    /** Resolves `true` once stored, so the editor can clear its draft. */
    add: async (text: string) => {
      try {
        await addNote.mutateAsync({ id, text });
        return true;
      } catch {
        failed();
        return false;
      }
    },
    remove: (note: string) => deleteNote.mutate({ id, note }, { onError: failed }),
    setUserVerdict: (verdict: UserVerdict | null) =>
      setVerdict.mutate({ id, verdict }, { onError: failed }),
    setLabels: (labels: Label[]) => setLabels.mutate({ id, labels }, { onError: failed }),
  };
}
