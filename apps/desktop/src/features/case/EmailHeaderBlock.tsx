import { formatSize } from "@/lib/format";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { AttachedFile, BodyFinding, HeaderRow } from "./body-model";
import { FindingBadge, SEVERITY_SOFT } from "./FindingBadge";

type EmailHeaderBlockProps = {
  rows: readonly HeaderRow[];
  attachments: readonly AttachedFile[];
  onSelect: (f: BodyFinding) => void;
};

function Badges({
  findings,
  onSelect,
}: {
  findings: readonly BodyFinding[];
  onSelect: (f: BodyFinding) => void;
}) {
  return findings.map((f) => (
    <FindingBadge
      key={f.n}
      n={f.n}
      severity={f.severity}
      summary={f.summary}
      onSelect={() => onSelect(f)}
    />
  ));
}

/** From, Reply-To, To and attachments as the recipient saw them; values are plain text. */
export function EmailHeaderBlock({ rows, attachments, onSelect }: EmailHeaderBlockProps) {
  const t = strings.body;
  return (
    <dl
      aria-label={t.emailHeader}
      className="grid grid-cols-[max-content_1fr] items-start gap-x-8 gap-y-3 p-6 text-sm"
    >
      {rows.map((row) => (
        <div key={row.name} className="contents">
          <dt className="py-1 text-muted-foreground">{row.name}</dt>
          <dd className="flex min-w-0 flex-wrap items-center gap-2">
            <span
              className={cn(
                "break-all rounded-md px-1.5 py-1 font-mono",
                row.findings[0] && SEVERITY_SOFT[row.findings[0].severity],
              )}
            >
              {row.value}
            </span>
            <Badges findings={row.findings} onSelect={onSelect} />
          </dd>
        </div>
      ))}
      {attachments.length > 0 ? (
        <>
          <dt className="py-1 text-muted-foreground">{t.attached}</dt>
          <dd>
            <ul className="flex flex-wrap gap-2">
              {attachments.map((a, i) => (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: attachments keep their order; names may repeat
                  key={i}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1",
                    a.findings[0] ? SEVERITY_SOFT[a.findings[0].severity] : "bg-muted",
                  )}
                >
                  <span className="break-all font-mono">{a.name}</span>
                  <span className="text-muted-foreground">
                    · {a.inline ? t.inline : formatSize(a.size)}
                  </span>
                  <Badges findings={a.findings} onSelect={onSelect} />
                </li>
              ))}
            </ul>
          </dd>
        </>
      ) : null}
    </dl>
  );
}
