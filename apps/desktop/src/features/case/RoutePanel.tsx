import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { AuthCheck, HeaderField, Hop } from "./headers-model";
import { TONE_DOT, TONE_SOFT, TONE_TEXT } from "./tone";

const t = strings.headers;

type RoutePanelProps = {
  hops: readonly Hop[];
  auth: readonly AuthCheck[] | null;
  checkedAt: string | null;
  authHeaders: readonly HeaderField[];
};

/** Received hops as a timeline, then SPF/DKIM/DMARC/ARC and the servers' own reports. */
export function RoutePanel({ hops, auth, checkedAt, authHeaders }: RoutePanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="hops-title" className="rounded-xl border bg-card p-6">
        <h3 id="hops-title" className="font-semibold text-lg">
          {t.hops}
        </h3>
        <p className="text-muted-foreground text-sm">{t.hopsHint}</p>
        {hops.length === 0 ? (
          <p className="mt-4 text-muted-foreground">{t.noHops}</p>
        ) : (
          <ol className="mt-4 border-l-2 pl-6">
            {hops.map((h) => (
              <li key={h.step} className="relative pb-5 last:pb-0">
                <span
                  aria-hidden="true"
                  className={cn(
                    "-left-[1.95rem] absolute top-1 size-3 rounded-full ring-4 ring-card",
                    h.step === 1 ? "bg-foreground" : "bg-muted-foreground",
                  )}
                />
                <p className="font-medium">
                  {t.hop(h.step)}
                  {h.step === 1 ? (
                    <span className="ml-2 text-muted-foreground text-sm">{t.origin}</span>
                  ) : null}
                  {h.delay ? (
                    <span className="ml-2 text-muted-foreground text-sm tabular-nums">
                      {t.delay(h.delay)}
                    </span>
                  ) : null}
                </p>
                <dl className="mt-1 grid grid-cols-[4rem_1fr] gap-x-3 text-sm">
                  {(
                    [
                      [t.hopFrom, h.from],
                      [t.hopBy, h.by],
                      [t.hopWith, h.with],
                    ] as const
                  ).map(([label, value]) =>
                    value ? (
                      <div key={label} className="contents">
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="wrap-anywhere font-mono">{value}</dd>
                      </div>
                    ) : null,
                  )}
                </dl>
                {h.date ? <p className="text-muted-foreground text-sm">{h.date}</p> : null}
              </li>
            ))}
          </ol>
        )}
      </section>
      <section aria-labelledby="auth-title" className="rounded-xl border bg-card p-6">
        <h3 id="auth-title" className="font-semibold text-lg">
          {t.auth}
        </h3>
        {auth === null ? (
          <p className="mt-2 text-muted-foreground">{t.authNotChecked}</p>
        ) : (
          <>
            {checkedAt ? (
              <p className="text-muted-foreground text-sm">{t.authChecked(checkedAt)}</p>
            ) : null}
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {auth.map((c) => (
                <li key={c.key} className={cn("rounded-lg p-4", TONE_SOFT[c.tone])}>
                  <p className="font-semibold">{c.label}</p>
                  <p className={cn("flex items-center gap-2 text-sm", TONE_TEXT[c.tone])}>
                    <span
                      aria-hidden="true"
                      className={cn("size-2 rounded-full", TONE_DOT[c.tone])}
                    />
                    {t.authStatus[c.status]}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
        {authHeaders.length > 0 ? (
          <>
            <h4 className="mt-6 font-medium text-sm">{t.authReported}</h4>
            <dl className="mt-2 divide-y border-y text-sm">
              {authHeaders.map((h, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: headers keep their message order
                <div key={i} className="grid gap-1 py-2 sm:grid-cols-[14rem_1fr] sm:gap-3">
                  <dt className="wrap-anywhere font-mono text-muted-foreground">{h.name}</dt>
                  <dd className="wrap-anywhere font-mono">{h.value}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : null}
      </section>
    </div>
  );
}
