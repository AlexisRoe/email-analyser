import { useParams } from "@tanstack/react-router";
import { SubBar, SubBarTabs } from "@/components/SubBar";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { strings } from "@/lib/strings";
import { DetectedPanel } from "./DetectedPanel";
import { FindingDetail } from "./FindingDetail";
import { HeaderFilters } from "./HeaderFilters";
import { HeaderFindings } from "./HeaderFindings";
import { HeaderTable } from "./HeaderTable";
import { LookFor } from "./LookFor";
import { RoutePanel } from "./RoutePanel";
import { useHeadersTab } from "./use-headers-tab";

const t = strings.headers;

export function HeadersPage() {
  // Rendered only under /case/$id, which validates the id.
  const { id = "" } = useParams({ strict: false });
  const h = useHeadersTab(id);

  const title = <h2 className="sr-only">{strings.case.headers}</h2>;
  if (!h.ready) {
    return (
      <>
        {title}
        {h.failed ? (
          <p role="alert">{t.loadFailed}</p>
        ) : (
          <p className="text-muted-foreground">{t.loading}</p>
        )}
      </>
    );
  }

  return (
    <Tabs value={h.view} onValueChange={h.setView} className="gap-4">
      {title}
      <SubBar>
        <SubBarTabs aria-label={t.views}>
          <TabsTrigger value="detected">
            {t.detected} <Count n={h.detected.cards.length} />
          </TabsTrigger>
          <TabsTrigger value="route">{t.route}</TabsTrigger>
          <TabsTrigger value="all">
            {t.all} <Count n={h.total} />
          </TabsTrigger>
        </SubBarTabs>
      </SubBar>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <TabsContent value="detected">
            <DetectedPanel detected={h.detected} />
          </TabsContent>
          <TabsContent value="route">
            <RoutePanel
              hops={h.hops}
              auth={h.auth}
              checkedAt={h.authCheckedAt}
              authHeaders={h.authHeaders}
            />
          </TabsContent>
          <TabsContent value="all">
            <section
              aria-labelledby="all-title"
              className="overflow-hidden rounded-xl border bg-card"
            >
              <div className="flex flex-col gap-3 p-6 pb-3">
                <h3 id="all-title" className="font-semibold text-lg">
                  {t.allTitle}
                </h3>
                <HeaderFilters state={h.table} />
                <p className="text-muted-foreground text-sm" aria-live="polite">
                  {t.showing(h.table.rows.length, h.table.total)}
                </p>
              </div>
              <HeaderTable rows={h.table.rows} focused={h.focused} />
            </section>
          </TabsContent>
        </div>
        <aside className="flex flex-col gap-6">
          <div className="rounded-xl border bg-card p-6">
            {h.selectedFinding ? (
              <FindingDetail
                finding={h.selectedFinding}
                onBack={h.clearSelection}
                onOpenIn={h.showInTable}
                onCopy={h.copy}
              />
            ) : (
              <HeaderFindings findings={h.findings} onSelect={h.select} />
            )}
          </div>
          <LookFor items={h.lookFor} />
        </aside>
      </div>
    </Tabs>
  );
}

function Count({ n }: { n: number }) {
  return <span className="ml-1 text-muted-foreground tabular-nums">{n}</span>;
}
