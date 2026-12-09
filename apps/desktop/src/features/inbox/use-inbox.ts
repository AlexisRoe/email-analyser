import { useDemoMode } from "@/hooks/use-demo-mode";
import { useImportMessages, useMessages } from "@/ipc/queries";

/** Inbox logic: import .eml files through the core's file dialog; offer demo data when empty. */
export function useInbox() {
  const importMessages = useImportMessages();
  const messages = useMessages();
  const demo = useDemoMode();
  // An error counts as empty too: before the real store exists the list command is not implemented.
  const empty = !messages.isPending && (messages.data?.length ?? 0) === 0;
  return {
    importFiles: () => importMessages.mutate(),
    isImporting: importMessages.isPending,
    importError: importMessages.error?.message ?? null,
    showDemoOffer: empty && !demo.enabled,
    startDemo: () => demo.setEnabled(true),
  };
}
