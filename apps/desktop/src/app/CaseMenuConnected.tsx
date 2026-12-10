import { CaseMenu } from "@/components/CaseMenu";
import { CaseMenuPanel } from "@/components/CaseMenuPanel";
import { DeleteCaseDialog } from "@/components/DeleteCaseDialog";
import { useCaseMenu } from "@/hooks/use-case-menu";
import { strings } from "@/lib/strings";

/** Case menu wired to the case's data and actions: on case routes and Settings/Accounts reached from one. */
export function CaseMenuConnected({ id }: { id: string }) {
  const m = useCaseMenu(id);
  return (
    <>
      <CaseMenu>
        {(close) =>
          m.data ? (
            <CaseMenuPanel
              data={m.data}
              onUserVerdict={m.setUserVerdict}
              onSaveNote={m.saveNote}
              onLabels={m.setLabels}
              onExport={m.exportReport}
              onCopyIocs={m.copyIocs}
              onDownload={m.downloadOriginal}
              onRunAgain={m.runAgain}
              onOpenAnother={() => {
                close();
                m.openAnother();
              }}
              onDelete={() => {
                close();
                m.setConfirmingDelete(true);
              }}
              onClose={close}
            />
          ) : (
            <p className="p-6 text-muted-foreground">{strings.caseMenu.loading}</p>
          )
        }
      </CaseMenu>
      <DeleteCaseDialog
        open={m.confirmingDelete}
        onOpenChange={m.setConfirmingDelete}
        onConfirm={m.deleteCase}
      />
    </>
  );
}
