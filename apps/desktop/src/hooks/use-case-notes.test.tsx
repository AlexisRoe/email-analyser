import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { phishingCase } from "@/demo";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { renderAt } from "@/test-utils";
import { useCaseNotes } from "./use-case-notes";

let notes: ReturnType<typeof useCaseNotes> | undefined;

function Probe() {
  notes = useCaseNotes(phishingCase.id);
  return (
    <p>
      {notes.notes === null
        ? "loading"
        : `${notes.userVerdict ?? "none"}|${notes.notes.map((n) => n.text).join(",")}`}
    </p>
  );
}

beforeEach(async () => {
  notes = undefined;
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await renderAt(
    `/case/${phishingCase.id}/body`,
    <QueryClientProvider client={client}>
      <Probe />
    </QueryClientProvider>,
  );
  await screen.findByText("none|");
});

test("user verdict is stored and shown", async () => {
  act(() => notes?.setUserVerdict("spam"));
  expect(await screen.findByText("spam|")).toBeInTheDocument();
});

test("notes are added newest first and deleted", async () => {
  await act(async () => {
    expect(await notes?.add("first")).toBe(true);
    await notes?.add("second");
  });
  expect(await screen.findByText("none|second,first")).toBeInTheDocument();
  const id = notes?.notes?.[0]?.id ?? "";
  act(() => notes?.remove(id));
  expect(await screen.findByText("none|first")).toBeInTheDocument();
});

test("a rejected note reports failure so the draft stays", async () => {
  let ok: boolean | undefined;
  await act(async () => {
    ok = await notes?.add("   ");
  });
  expect(ok).toBe(false);
});
