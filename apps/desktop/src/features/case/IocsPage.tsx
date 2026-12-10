import { useParams } from "@tanstack/react-router";
import { SubBar, SubBarTabs } from "@/components/SubBar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { strings } from "@/lib/strings";
import { FindingDetail } from "./FindingDetail";
import { HeaderFindings } from "./HeaderFindings";
import { ImageCards } from "./ImageCards";
import { DomainsTable, IpsTable, LinksTable } from "./IocTables";
import { LookFor } from "./LookFor";
import { useIocsTab } from "./use-iocs-tab";
import { VtNoticeDialog } from "./VtNoticeDialog";

const t = strings.iocs;

export function IocsPage() {
  // Rendered only under /case/$id, which validates the id.
  const { id = "" } = useParams({ strict: false });
  const i = useIocsTab(id);

  const title = <h2 className="sr-only">{strings.case.iocs}</h2>;
  if (!i.ready) {
    return (
      <>
        {title}
        {i.failed ? (
          <p role="alert">{t.loadFailed}</p>
        ) : (
          <p className="text-muted-foreground">{t.loading}</p>
        )}
      </>
    );
  }

  return (
    <Tabs value={i.view} onValueChange={i.setView} className="gap-4">
      {title}
      <SubBar
        actions={
          <div className="flex gap-2">
            <Button variant="outline" aria-pressed={i.flaggedOnly} onClick={i.toggleFlaggedOnly}>
              {t.flaggedOnly}
            </Button>
            <Button variant="outline" onClick={i.copyAll}>
              {t.copyAll}
            </Button>
          </div>
        }
      >
        <SubBarTabs aria-label={t.views}>
          <TabsTrigger value="links">
            {t.links} <Count n={i.counts.links} />
          </TabsTrigger>
          <TabsTrigger value="domains">
            {t.domains} <Count n={i.counts.domains} />
          </TabsTrigger>
          <TabsTrigger value="ips">
            {t.ips} <Count n={i.counts.ips} />
          </TabsTrigger>
          <TabsTrigger value="images">
            {t.images} <Count n={i.counts.images} />
          </TabsTrigger>
        </SubBarTabs>
      </SubBar>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <TabsContent value="links">
            <LinksTable
              rows={i.links}
              focused={i.focused}
              flaggedOnly={i.flaggedOnly}
              checking={i.checking}
              onCheck={i.checkUrl}
            />
          </TabsContent>
          <TabsContent value="domains">
            <DomainsTable rows={i.domains} focused={i.focused} flaggedOnly={i.flaggedOnly} />
          </TabsContent>
          <TabsContent value="ips">
            <IpsTable rows={i.ips} focused={i.focused} flaggedOnly={i.flaggedOnly} />
          </TabsContent>
          <TabsContent value="images">
            <ImageCards rows={i.images} focused={i.focused} flaggedOnly={i.flaggedOnly} />
          </TabsContent>
        </div>
        <aside className="flex flex-col gap-6">
          <div className="rounded-xl border bg-card p-6">
            {i.selectedFinding ? (
              <FindingDetail
                finding={i.selectedFinding}
                onBack={i.clearSelection}
                onOpenIn={i.showInTable}
                onCopy={i.copy}
              />
            ) : (
              <HeaderFindings
                findings={i.findings}
                onSelect={i.select}
                title={t.findingsTitle(i.viewTitle)}
                count={t.findingsCount}
              />
            )}
          </div>
          <LookFor items={i.lookFor} title={t.lookFor} />
        </aside>
      </div>
      <VtNoticeDialog
        open={i.vtNotice.open}
        onConfirm={i.vtNotice.confirm}
        onCancel={i.vtNotice.cancel}
      />
    </Tabs>
  );
}

function Count({ n }: { n: number }) {
  return <span className="ml-1 text-muted-foreground tabular-nums">{n}</span>;
}
