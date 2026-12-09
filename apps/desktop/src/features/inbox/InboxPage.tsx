import { Link } from "@tanstack/react-router";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { SAMPLE_CASE_ID } from "@/lib/sample";
import { strings } from "@/lib/strings";
import { CaseFilters } from "./CaseFilters";
import { CaseList } from "./CaseList";
import { ColorLegend } from "./ColorLegend";
import { DemoOffer } from "./DemoOffer";
import { DropZone } from "./DropZone";
import { ImportError } from "./ImportError";
import { useInbox } from "./use-inbox";

/** Home: open an .eml, recent cases. */
export function InboxPage() {
  const inbox = useInbox();
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="text-center">
        <h2 className="font-bold text-3xl tracking-tight">{strings.inbox.hero}</h2>
        <p className="mt-3 text-lg text-muted-foreground">{strings.inbox.heroText}</p>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <DropZone onChoose={inbox.importFiles} pending={inbox.isImporting} />
          <ImportError message={inbox.importError} />
          <ColorLegend />
        </div>
        <section aria-labelledby="recent-cases" className="flex flex-col gap-3">
          <h3 id="recent-cases" className="text-muted-foreground text-sm">
            {strings.inbox.recent}
          </h3>
          {inbox.totalCases > 0 || inbox.filtersActive ? (
            <CaseFilters
              filters={inbox.filters}
              labels={inbox.labels}
              active={inbox.filtersActive}
              onChange={inbox.setFilter}
              onReset={inbox.resetFilters}
            />
          ) : null}
          {inbox.showDemoOffer ? (
            <DemoOffer onStart={inbox.startDemo} />
          ) : inbox.loadError !== null ? (
            <Alert variant="destructive">
              <AlertTitle>{strings.inbox.loadFailed}</AlertTitle>
              <AlertDescription>{inbox.loadError}</AlertDescription>
            </Alert>
          ) : inbox.isLoading ? null : (
            <CaseList rows={inbox.rows} total={inbox.totalCases} />
          )}
        </section>
      </div>
      <p className="text-center text-muted-foreground text-sm">
        {strings.inbox.help} <strong>{strings.inbox.helpSave}</strong> {strings.inbox.helpOr}{" "}
        <strong>{strings.inbox.helpDownload}</strong>
        {strings.inbox.helpSample}{" "}
        <Link
          to="/case/$id/body"
          params={{ id: SAMPLE_CASE_ID }}
          className="text-primary underline underline-offset-4"
        >
          {strings.inbox.sample}
        </Link>
        .
      </p>
    </div>
  );
}
