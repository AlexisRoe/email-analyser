import { useParams } from "@tanstack/react-router";
import { SubBar, SubBarTabs } from "@/components/SubBar";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { strings } from "@/lib/strings";
import { AttachmentItem } from "./AttachmentItem";
import { FindingDetail } from "./FindingDetail";
import { HeaderFindings } from "./HeaderFindings";
import { HexDialog } from "./HexDialog";
import { LookFor } from "./LookFor";
import { useAttachmentsTab } from "./use-attachments-tab";

const t = strings.attachments;

export function AttachmentsPage() {
  // Rendered only under /case/$id, which validates the id.
  const { id = "" } = useParams({ strict: false });
  const a = useAttachmentsTab(id);

  const title = <h2 className="sr-only">{strings.case.attachments}</h2>;
  if (!a.ready) {
    return (
      <>
        {title}
        {a.failed ? (
          <p role="alert">{t.loadFailed}</p>
        ) : (
          <p className="text-muted-foreground">{t.loading}</p>
        )}
      </>
    );
  }

  return (
    <Tabs value={a.filter} onValueChange={a.setFilter} className="gap-4">
      {title}
      {a.total > 0 ? (
        <SubBar>
          {/* Scrolls sideways when there are many attachments. */}
          <SubBarTabs aria-label={t.filter}>
            <TabsTrigger value="all">
              {t.all} <span className="text-muted-foreground tabular-nums">{a.total}</span>
            </TabsTrigger>
            {a.chips.map((c) => (
              <TabsTrigger key={c.id} value={c.id} title={c.name}>
                <span className="max-w-64 truncate">{c.name}</span>
                <span className="text-muted-foreground tabular-nums">{c.size}</span>
              </TabsTrigger>
            ))}
          </SubBarTabs>
        </SubBar>
      ) : null}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {a.total === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-muted-foreground">{t.noAttachments}</p>
        ) : (
          // One panel whose value follows the filter: the cards are filtered, not split by tab.
          <TabsContent value={a.filter} className="flex min-w-0 flex-col gap-4">
            {a.cards.map((c) => (
              <AttachmentItem
                key={c.id}
                card={c}
                focused={a.focused.includes(c.index)}
                saving={a.saving === c.id}
                onInspect={() => a.inspect(c)}
                onSave={() => a.saveZip(c)}
                onCopyHash={() => a.copyHash(c)}
              />
            ))}
          </TabsContent>
        )}
        <aside className="flex flex-col gap-6">
          <div className="rounded-xl border bg-card p-6">
            {a.selectedFinding ? (
              <FindingDetail
                finding={a.selectedFinding}
                onBack={a.clearSelection}
                onOpenIn={a.showAttachment}
                onCopy={a.copy}
              />
            ) : (
              <HeaderFindings
                findings={a.findings}
                onSelect={a.select}
                title={t.findingsTitle}
                count={t.findingsCount}
              />
            )}
          </div>
          {a.lookFor.length > 0 ? <LookFor items={a.lookFor} title={t.lookFor} /> : null}
        </aside>
      </div>
      <HexDialog view={a.hex} />
    </Tabs>
  );
}
