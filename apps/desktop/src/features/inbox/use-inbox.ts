import { useImportMessages } from "@/ipc/queries";

/** Inbox logic: import .eml files through the core's file dialog. */
export function useInbox() {
  const importMessages = useImportMessages();
  return {
    importFiles: () => importMessages.mutate(),
    isImporting: importMessages.isPending,
    importError: importMessages.error?.message ?? null,
  };
}
