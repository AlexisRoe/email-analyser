import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { AttachmentCard, ReputationBadge, TypeCheck } from "./attachments-model";
import type { Tone } from "./headers-model";
import { TONE_SOFT, TONE_TEXT } from "./tone";

const t = strings.attachments;

const CHECK_TONE: Record<TypeCheck, Tone> = {
  disguised: "risk",
  verified: "verified",
  unchecked: "neutral",
};
const CHECK_TEXT: Record<TypeCheck, string> = {
  disguised: t.disguised,
  verified: t.verified,
  unchecked: t.unchecked,
};

type AttachmentItemProps = {
  card: AttachmentCard;
  /** Outlined: the selected finding points at it. */
  focused: boolean;
  saving: boolean;
  onInspect: () => void;
  onSave: () => void;
  onCopyHash: () => void;
};

/** One attachment: declared vs. sniffed type, hash, actions. Name and types are plain text. */
export function AttachmentItem({
  card: c,
  focused,
  saving,
  onInspect,
  onSave,
  onCopyHash,
}: AttachmentItemProps) {
  const tone = CHECK_TONE[c.check];
  const titleId = `attachment-${c.index}`;
  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        "rounded-xl border bg-card p-6",
        focused && "outline-2 outline-ring -outline-offset-2",
      )}
    >
      <div className="flex flex-wrap items-baseline gap-3">
        <h3
          id={titleId}
          className={cn("wrap-anywhere rounded px-1.5 font-mono text-lg", TONE_SOFT[tone])}
        >
          {c.name}
        </h3>
        <span className={cn("font-medium text-sm", TONE_TEXT[tone])}>{CHECK_TEXT[c.check]}</span>
        <Reputation badge={c.reputation} />
      </div>
      <dl className="mt-4 grid grid-cols-[8rem_minmax(0,1fr)] gap-x-4 gap-y-2">
        <dt className="text-muted-foreground">{t.claims}</dt>
        <dd className="wrap-anywhere font-mono">{c.claimed}</dd>
        <dt className="text-muted-foreground">{t.actually}</dt>
        <dd className={cn("wrap-anywhere font-mono", c.check !== "unchecked" && TONE_TEXT[tone])}>
          {c.actual}
        </dd>
        <dt className="text-muted-foreground">{t.shownAs}</dt>
        <dd className="wrap-anywhere font-mono">{c.shownAs}</dd>
        <dt className="text-muted-foreground">{t.size}</dt>
        <dd className="font-mono">{c.sizeText}</dd>
        <dt className="text-muted-foreground">{t.sha256}</dt>
        <dd className="break-all font-mono">{c.sha256}</dd>
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="outline" onClick={onInspect}>
          {t.inspect}
        </Button>
        <Button variant="outline" onClick={onSave} disabled={saving}>
          {t.saveZip}
        </Button>
        <Button variant="outline" onClick={onCopyHash}>
          {t.copyHash}
        </Button>
      </div>
    </article>
  );
}

/** Placeholder until hash lookups land: shows a stored VirusTotal result, else "Not checked". */
function Reputation({ badge }: { badge: ReputationBadge }) {
  const text =
    badge.state === "flagged"
      ? t.repFlagged(badge.malicious, badge.suspicious)
      : badge.state === "clean"
        ? t.repClean
        : t.repUnchecked;
  return (
    <Badge
      variant="outline"
      className={cn(
        badge.state === "flagged" && "border-risk text-risk",
        badge.state === "clean" && "border-verified text-verified",
      )}
    >
      <span className="sr-only">{t.reputation}: </span>
      {text}
    </Badge>
  );
}
