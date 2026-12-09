import { useParams } from "@tanstack/react-router";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { AttachmentItem } from "./AttachmentItem";
import { FindingDetail } from "./FindingDetail";
import { HeaderFindings } from "./HeaderFindings";
import { HexDialog } from "./HexDialog";
import { LookFor } from "./LookFor";
import { useAttachmentsTab } from "./use-attachments-tab";

const t = strings.attachments;
const CHIP =
  "inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 py-1 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring";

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
    <div className="flex flex-col gap-4">
      {title}
      {a.total > 0 ? (
        <ul aria-label={t.filter} className="flex flex-wrap gap-2">
          <li>
            <button
              type="button"
              aria-pressed={a.filter === "all"}
              onClick={() => a.setFilter("all")}
              className={cn(CHIP, a.filter === "all" && "bg-primary text-primary-foreground")}
            >
              {t.all} <span className="tabular-nums opacity-70">{a.total}</span>
            </button>
          </li>
          {a.chips.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={a.filter === c.id}
                onClick={() => a.setFilter(c.id)}
                className={cn(CHIP, a.filter === c.id && "bg-primary text-primary-foreground")}
              >
                <span className="wrap-anywhere">{c.name}</span>
                <span className="whitespace-nowrap tabular-nums opacity-70">{c.size}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {a.total === 0 ? (
            <p className="rounded-xl border bg-card p-6 text-muted-foreground">{t.noAttachments}</p>
          ) : (
            a.cards.map((c) => (
              <AttachmentItem
                key={c.id}
                card={c}
                focused={a.focused.includes(c.index)}
                saving={a.saving === c.id}
                onInspect={() => a.inspect(c)}
                onSave={() => a.saveZip(c)}
                onCopyHash={() => a.copyHash(c)}
              />
            ))
          )}
        </div>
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
    </div>
  );
}
