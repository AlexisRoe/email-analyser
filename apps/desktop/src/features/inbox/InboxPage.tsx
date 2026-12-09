import { PageHeader } from "@/components/PageHeader";
import { strings } from "@/lib/strings";
import { DemoOffer } from "./DemoOffer";
import { ImportButton } from "./ImportButton";
import { ImportError } from "./ImportError";
import { useInbox } from "./use-inbox";

// Stub: message list and drag-and-drop import (drops are handled by the core, not the UI).
export function InboxPage() {
  const { importFiles, isImporting, importError, showDemoOffer, startDemo } = useInbox();
  return (
    <section>
      <PageHeader title={strings.inbox.title}>
        <ImportButton onImport={importFiles} pending={isImporting} />
      </PageHeader>
      <ImportError message={importError} />
      {showDemoOffer ? <DemoOffer onStart={startDemo} /> : null}
    </section>
  );
}
