import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, test } from "vitest";
import { phishingCase } from "@/demo";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { renderAt } from "@/test-utils";
import { useLastCaseStore } from "./use-last-case-store";
import { useMenuCase } from "./use-menu-case";

function Probe({ caseId }: { caseId: string | null }) {
  return <p>menu:{useMenuCase(caseId) ?? "none"}</p>;
}

function withClient(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
}

beforeEach(() => {
  localStorage.clear();
  useLastCaseStore.setState({ id: null });
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
});

test("in a case: that case, and it is remembered", async () => {
  await renderAt("/case/abc/body", withClient(<Probe caseId="abc" />));
  expect(await screen.findByText("menu:abc")).toBeInTheDocument();
  expect(useLastCaseStore.getState().id).toBe("abc");
});

test("Settings reached from an existing case keeps its menu", async () => {
  useLastCaseStore.setState({ id: phishingCase.id });
  await renderAt("/settings", withClient(<Probe caseId={null} />));
  expect(await screen.findByText(`menu:${phishingCase.id}`)).toBeInTheDocument();
});

test("Settings with a case that no longer exists: general menu", async () => {
  useLastCaseStore.setState({ id: "gone" });
  await renderAt("/accounts", withClient(<Probe caseId={null} />));
  expect(await screen.findByText("menu:none")).toBeInTheDocument();
});

test("inbox forgets the case", async () => {
  useLastCaseStore.setState({ id: phishingCase.id });
  await renderAt("/", withClient(<Probe caseId={null} />));
  expect(await screen.findByText("menu:none")).toBeInTheDocument();
  await act(async () => {});
  expect(useLastCaseStore.getState().id).toBeNull();
});
