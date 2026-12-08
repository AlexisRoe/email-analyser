import DOMPurify from "dompurify";

/**
 * Renders already-sanitised email HTML (from the engine via `get_safe_body`).
 *
 * Defence in depth:
 * 1. The engine sanitises with an allowlist (ammonia) and rewrites links to inert markers.
 * 2. DOMPurify runs a second pass here.
 * 3. The iframe is fully sandboxed: `sandbox=""` means no scripts, no same-origin, no forms,
 *    no popups, no top navigation. Never add `allow-scripts` or `allow-same-origin`.
 * 4. The document gets its own CSP that blocks every network fetch.
 */
export const FRAME_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";

export function buildSrcDoc(sanitisedHtml: string): string {
  const clean = DOMPurify.sanitize(sanitisedHtml, {
    FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "base", "meta", "link"],
    FORBID_ATTR: ["srcset", "action", "formaction", "ping"],
    ALLOW_UNKNOWN_PROTOCOLS: false,
  });
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${FRAME_CSP}"></head><body>${clean}</body></html>`;
}

export function SafeEmailFrame({ html, title }: { html: string; title: string }) {
  return (
    <iframe
      title={title}
      sandbox=""
      referrerPolicy="no-referrer"
      srcDoc={buildSrcDoc(html)}
      className="h-full w-full border-0 bg-white"
    />
  );
}
