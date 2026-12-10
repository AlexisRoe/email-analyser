import { useParams } from "@tanstack/react-router";
import type { CaseTab } from "@/components/CaseTabs";
import type { Report } from "@/ipc/bindings";
import { useReport } from "@/ipc/queries";
import { strings } from "@/lib/strings";

type Anchored = "header" | "attachment" | "ioc";

/** Red dot: a risk finding points into this section. */
function riskIn(report: Report, kind: Anchored): boolean {
  return report.findings.some(
    (f) => f.severity === "risk" && f.anchors.some((a) => a.kind === kind),
  );
}

function tabsOf(report: Report | undefined): readonly CaseTab[] {
  const doc = report?.document;
  const { links, domains, ips, images } = doc?.ioc ?? {};
  return [
    { to: "/case/$id/dashboard", label: strings.tabs.dashboard },
    {
      to: "/case/$id/headers",
      label: strings.tabs.headers,
      count: doc?.headers.length,
      alert: report && riskIn(report, "header"),
    },
    {
      to: "/case/$id/body",
      label: strings.tabs.body,
      alert: report?.findings.some((f) => f.severity === "risk"),
    },
    {
      to: "/case/$id/attachments",
      label: strings.tabs.attachments,
      count: doc?.attachments.length,
      alert: report && riskIn(report, "attachment"),
    },
    {
      to: "/case/$id/iocs",
      label: strings.tabs.iocs,
      // Same sum as the four sub-tabs of the IOCs tab.
      count:
        links && domains && ips && images
          ? links.length + domains.length + ips.length + images.length
          : undefined,
      alert: report && riskIn(report, "ioc"),
    },
  ];
}

/** Case id and tabs (counts and red dots once the report is loaded) on a case route, else `null`. */
export function useCaseTabs(): { id: string; tabs: readonly CaseTab[] } | null {
  const { id } = useParams({ strict: false });
  const report = useReport(id ?? "", id !== undefined);
  return id ? { id, tabs: tabsOf(report.data?.report) } : null;
}
