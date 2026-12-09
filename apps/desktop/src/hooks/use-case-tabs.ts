import { useParams } from "@tanstack/react-router";
import type { CaseTab } from "@/components/CaseTabs";
import { strings } from "@/lib/strings";

const TABS: readonly CaseTab[] = [
  { to: "/case/$id/body", label: strings.tabs.body },
  { to: "/case/$id/headers", label: strings.tabs.headers },
  { to: "/case/$id/attachments", label: strings.tabs.attachments },
  { to: "/case/$id/iocs", label: strings.tabs.iocs },
];

/** Case id and tabs when on a case route, else `null`. Counts and red dots come with the report (later ticket). */
export function useCaseTabs(): { id: string; tabs: readonly CaseTab[] } | null {
  const { id } = useParams({ strict: false });
  return id ? { id, tabs: TABS } : null;
}
