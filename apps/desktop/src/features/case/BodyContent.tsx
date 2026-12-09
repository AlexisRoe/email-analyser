import { strings } from "@/lib/strings";
import { SafeEmailFrame } from "@/sandbox/SafeEmailFrame";

/** Rendered view: sanitised HTML in the sandboxed frame, highlights included. */
export function RenderedBody({ html }: { html: string }) {
  return (
    <div className="h-[32rem] overflow-hidden rounded-lg border bg-white">
      <SafeEmailFrame html={html} title={strings.body.frameTitle} />
    </div>
  );
}

type TextBodyProps = { label: string; text: string | null; failed?: boolean };

/** Plain text or source: always rendered as text, never as HTML or links. */
export function TextBody({ label, text, failed = false }: TextBodyProps) {
  if (failed) return <p role="alert">{strings.body.loadFailed}</p>;
  if (text === null) return <p className="text-muted-foreground">{strings.body.loading}</p>;
  return (
    <section aria-label={label}>
      <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap break-all rounded-lg border bg-muted/40 p-4 font-mono text-sm">
        {text === "" ? strings.body.noBody : text}
      </pre>
    </section>
  );
}
