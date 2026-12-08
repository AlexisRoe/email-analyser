import { useImportMessages } from "../../ipc/queries";

// Stub: message list and drag-and-drop import (drops are handled by the core, not the UI).
export function InboxPage() {
  const importMessages = useImportMessages();
  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Inbox</h2>
      <button
        type="button"
        className="min-h-11 rounded bg-neutral-900 px-4 text-white"
        onClick={() => importMessages.mutate()}
      >
        Open .eml files…
      </button>
      {importMessages.error ? (
        <p className="mt-4 text-sm text-red-700">{importMessages.error.message}</p>
      ) : null}
    </section>
  );
}
