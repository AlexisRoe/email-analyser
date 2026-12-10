import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, test } from "vitest";
import { phishingCase } from "@/demo";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { renderAt } from "@/test-utils";
import { useCaseTabs } from "./use-case-tabs";

function Probe() {
  const tabs = useCaseTabs();
  return (
    <p>
      {tabs
        ? `${tabs.id}:${tabs.tabs.map((t) => `${t.label}${t.count ?? ""}${t.alert ? "!" : ""}`).join(",")}`
        : "none"}
    </p>
  );
}

function withClient(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
}

beforeEach(() => {
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
});

test("returns the case id and the five tabs on a case route", async () => {
  await renderAt("/case/abc/iocs", withClient(<Probe />));
  expect(
    await screen.findByText("abc:Dashboard,Headers,Body,Attachments,IOCs"),
  ).toBeInTheDocument();
});

test("counts and red dots once the report is loaded; IOCs = sum of the sub-tabs", async () => {
  const doc = phishingCase.report.report.document;
  await renderAt(`/case/${phishingCase.id}/iocs`, withClient(<Probe />));
  expect(
    await screen.findByText(
      `${phishingCase.id}:Dashboard,Headers${doc.headers.length}!,Body!,Attachments1!,IOCs16!`,
    ),
  ).toBeInTheDocument();
});

test("returns null elsewhere", async () => {
  await renderAt("/settings", withClient(<Probe />));
  expect(await screen.findByText("none")).toBeInTheDocument();
});
