import { expect, test } from "vitest";
import { commands, events, mockCommands } from "@/ipc/bindings";
import { createDemoBackend } from "./backend";
import { phishingCase } from "./index";

test("through the generated bindings: data comes back as ok, throws as typed errors", async () => {
  mockCommands(createDemoBackend({ storage: localStorage }));
  const ok = await commands.getReport(phishingCase.id);
  expect(ok).toMatchObject({ status: "ok", data: { score: 82 } });
  const err = await commands.getReport("0".repeat(64));
  expect(err).toEqual({ status: "error", error: { kind: "not_found" } });
});

test("import emits analysisDone through the real event API", async () => {
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
  const seen = new Promise<string>((resolve) => {
    void events.analysisDone.listen((e) => resolve(e.payload.id));
  });
  const imported = await commands.importMessages();
  if (imported.status !== "ok") throw new Error("import failed");
  expect(await seen).toBe(imported.data[0]);
});
