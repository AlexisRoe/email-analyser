import { useParams } from "@tanstack/react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { strings } from "@/lib/strings";
import { RenderedBody, TextBody } from "./BodyContent";
import { EmailHeaderBlock } from "./EmailHeaderBlock";
import { FindingDetail } from "./FindingDetail";
import { HeaderChips } from "./HeaderChips";
import { HighlightLegend } from "./HighlightLegend";
import { StandsOut } from "./StandsOut";
import { useBody } from "./use-body";

const t = strings.body;

export function BodyPage() {
  // Rendered only under /case/$id, which validates the id.
  const { id = "" } = useParams({ strict: false });
  const b = useBody(id);

  const title = <h2 className="sr-only">{strings.case.body}</h2>;
  if (b.failed || !b.model) {
    return (
      <>
        {title}
        {b.failed ? (
          <p role="alert">{t.loadFailed}</p>
        ) : (
          <p className="text-muted-foreground">{t.loading}</p>
        )}
      </>
    );
  }
  const { model } = b;

  return (
    <Tabs value={b.view} onValueChange={b.setView} className="gap-4">
      {title}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <TabsList aria-label={t.views}>
          <TabsTrigger value="rendered">{t.rendered}</TabsTrigger>
          <TabsTrigger value="plain">{t.plain}</TabsTrigger>
          <TabsTrigger value="source">{t.source}</TabsTrigger>
        </TabsList>
        <HighlightLegend />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <HeaderChips findings={model.chips} onSelect={b.select} />
          <div className="overflow-hidden rounded-xl border bg-card">
            <EmailHeaderBlock
              rows={model.headerRows}
              attachments={model.attachments}
              onSelect={b.select}
            />
            <div className="border-t bg-muted/40 p-6">
              <TabsContent value="rendered">
                <RenderedBody html={b.frameHtml} />
              </TabsContent>
              <TabsContent value="plain">
                <TextBody label={t.plain} text={b.plain} />
              </TabsContent>
              <TabsContent value="source">
                <TextBody label={t.source} text={b.source} failed={b.sourceFailed} />
              </TabsContent>
            </div>
          </div>
        </div>
        <aside className="rounded-xl border bg-card p-6">
          {b.selected ? (
            <FindingDetail
              finding={b.selected}
              onBack={b.clearSelection}
              onOpenIn={b.openIn}
              onCopy={b.copy}
            />
          ) : (
            <StandsOut findings={model.findings} onSelect={b.select} />
          )}
        </aside>
      </div>
    </Tabs>
  );
}
