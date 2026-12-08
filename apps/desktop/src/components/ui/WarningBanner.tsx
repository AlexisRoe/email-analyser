import type { ReactNode } from "react";

/** Wording from the concept doc; shown in Settings and before the first lookup. */
export const VT_WARNING =
  "Lookups go to VirusTotal (Google). Everything you look up — file hashes, domains, URLs — is added to VirusTotal's dataset and visible to its community. Uploaded files can be downloaded by other VirusTotal customers. Your free key allows 500 lookups per day, 4 per minute, and is for non-commercial use only.";

export function WarningBanner({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert" className="rounded border border-amber-300 bg-amber-50 p-4 text-sm">
      <p className="font-semibold">{title}</p>
      <p className="mt-1">{children}</p>
    </div>
  );
}
