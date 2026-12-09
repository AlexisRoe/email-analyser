import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { AppError, MessageId, MockCommandHandlers } from "@/ipc/bindings";
import { createDemoBackend } from "./backend";
import { DEMO_CASES, phishingCase } from "./index";
import { DEFAULT_SETTINGS } from "./settings";

const PHISH = phishingCase.id;
const LEGIT = DEMO_CASES[1]?.id as MessageId;
const ATTACHMENT = phishingCase.report.report.document.attachments[0]?.id as string;

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

let storage: Storage;
let done: MessageId[];
let api: MockCommandHandlers;

beforeEach(() => {
  vi.useFakeTimers();
  storage = memoryStorage();
  done = [];
  api = createDemoBackend({ storage, analysisMs: 100, emitDone: (id) => done.push(id) });
});
afterEach(() => vi.useRealTimers());

/** The kind of error a command throws (the bindings turn it into `{ status: "error" }`). */
function errorKind(run: () => unknown): AppError["kind"] | "no error" {
  try {
    run();
  } catch (e) {
    return (e as AppError).kind;
  }
  return "no error";
}

test("appInfo answers", () => {
  expect(api.appInfo()).toMatchObject({ app_version: "demo" });
});

test("lists the fixtures newest first", () => {
  const rows = api.listMessages({ query: { cursor: null, limit: 100 } }) as { id: string }[];
  expect(rows.map((r) => r.id)).toEqual([PHISH, LEGIT, DEMO_CASES[2]?.id]);
  expect(rows[0]).toMatchObject({
    status: "done",
    verdict: "phishing",
    score: 82,
    has_note: false,
  });
});

test("paginates by cursor and rejects bad queries", () => {
  const first = api.listMessages({ query: { cursor: null, limit: 1 } }) as { id: string }[];
  const next = api.listMessages({ query: { cursor: first[0]?.id ?? null, limit: 1 } }) as {
    id: string;
  }[];
  expect(next.map((r) => r.id)).toEqual([LEGIT]);
  expect(errorKind(() => api.listMessages({ query: { cursor: "nope", limit: 1 } }))).toBe(
    "invalid_input",
  );
  expect(errorKind(() => api.listMessages({ query: { cursor: null, limit: 0 } }))).toBe(
    "invalid_input",
  );
  expect(errorKind(() => api.listMessages({ query: { cursor: null, limit: 501 } }))).toBe(
    "invalid_input",
  );
});

test("getReport, getSafeBody and getHeaders answer; unknown ids are not found", () => {
  expect(api.getReport({ id: PHISH })).toMatchObject({ score: 82 });
  expect(api.getSafeBody({ id: PHISH })).toContain("payslip");
  expect(api.getHeaders({ id: PHISH })).toHaveLength(31);
  for (const run of [
    () => api.getReport({ id: "0".repeat(64) }),
    () => api.getSafeBody({ id: "0".repeat(64) }),
    () => api.getHeaders({ id: "0".repeat(64) }),
  ]) {
    expect(errorKind(run)).toBe("not_found");
  }
});

test("returned reports are copies: callers cannot mutate the store", () => {
  const r = api.getReport({ id: PHISH }) as { score: number };
  r.score = 1;
  expect(api.getReport({ id: PHISH })).toMatchObject({ score: 82 });
});

test("new backends start from pristine data (reload resets)", () => {
  api.setNote({ id: PHISH, note: "x" });
  api.deleteMessages({ scope: { scope: "all" } });
  const fresh = createDemoBackend({ storage, emitDone: () => undefined });
  expect((fresh.listMessages({ query: { cursor: null, limit: 10 } }) as unknown[]).length).toBe(3);
  expect(fresh.getReport({ id: PHISH })).toMatchObject({ note: null });
});

test("verdict, note and labels mutate memory and show in the list", () => {
  api.setUserVerdict({ id: PHISH, verdict: "phishing" });
  api.setNote({ id: PHISH, note: "reported to SOC" });
  api.setLabels({ id: PHISH, labels: [{ name: "Escalated", color: "red" }] });
  expect(api.getReport({ id: PHISH })).toMatchObject({
    user_verdict: "phishing",
    note: "reported to SOC",
    labels: [{ name: "Escalated", color: "red" }],
  });
  const row = (
    api.listMessages({ query: { cursor: null, limit: 1 } }) as Record<string, unknown>[]
  )[0];
  expect(row).toMatchObject({
    user_verdict: "phishing",
    has_note: true,
    labels: [{ name: "Escalated" }],
  });
  api.setUserVerdict({ id: PHISH, verdict: null });
  api.setNote({ id: PHISH, note: "" });
  expect(api.getReport({ id: PHISH })).toMatchObject({ user_verdict: null, note: null });
});

test("mutations validate input like the real commands", () => {
  const label = { name: "x", color: "blue" } as const;
  expect(errorKind(() => api.setNote({ id: PHISH, note: "a".repeat(10_001) }))).toBe(
    "invalid_input",
  );
  expect(errorKind(() => api.setLabels({ id: PHISH, labels: Array(11).fill(label) }))).toBe(
    "invalid_input",
  );
  expect(errorKind(() => api.setLabels({ id: PHISH, labels: [{ name: "", color: "blue" }] }))).toBe(
    "invalid_input",
  );
  expect(
    errorKind(() => api.setLabels({ id: PHISH, labels: [{ name: "a\nb", color: "blue" }] })),
  ).toBe("invalid_input");
  expect(errorKind(() => api.setNote({ id: "0".repeat(64), note: "x" }))).toBe("not_found");
  expect(errorKind(() => api.setUserVerdict({ id: "0".repeat(64), verdict: "spam" }))).toBe(
    "not_found",
  );
  expect(errorKind(() => api.setLabels({ id: "0".repeat(64), labels: [] }))).toBe("not_found");
});

test("import adds the sample, analyses it, then emits analysisDone", () => {
  const [id] = api.importMessages() as MessageId[];
  expect(id).toMatch(/^[0-9a-f]{64}$/);
  const pending = (
    api.listMessages({ query: { cursor: null, limit: 10 } }) as {
      id: string;
      status: string;
      score: number | null;
      verdict: string;
    }[]
  ).find((r) => r.id === id);
  expect(pending).toMatchObject({ status: "analysing", score: null, verdict: "unknown" });
  expect(errorKind(() => api.getReport({ id: id as string }))).toBe("not_found");
  expect(done).toEqual([]);
  vi.advanceTimersByTime(100);
  expect(done).toEqual([id]);
  expect(api.getReport({ id: id as string })).toMatchObject({ score: 82 });
  const [second] = api.importMessages() as MessageId[];
  expect(second).not.toBe(id);
});

test("reanalyse runs again and clears staleness", () => {
  api.reanalyse({ id: LEGIT });
  expect(errorKind(() => api.getReport({ id: LEGIT }))).toBe("not_found");
  vi.advanceTimersByTime(100);
  expect(done).toEqual([LEGIT]);
  expect(api.getReport({ id: LEGIT })).toMatchObject({ stale: false });
  expect(errorKind(() => api.reanalyse({ id: "0".repeat(64) }))).toBe("not_found");
});

test("a message deleted while analysing never reports done", () => {
  const [id] = api.importMessages() as MessageId[];
  api.deleteMessages({ scope: { scope: "messages", ids: [id as string] } });
  vi.advanceTimersByTime(100);
  expect(done).toEqual([]);
});

test("deleteMessages by ids, sender and all", () => {
  expect(
    api.deleteMessages({ scope: { scope: "messages", ids: [LEGIT, LEGIT, "0".repeat(64)] } }),
  ).toBe(1);
  expect(api.deleteMessages({ scope: { scope: "sender", address: "HR@c0ntoso-hr.test" } })).toBe(1);
  expect(api.deleteMessages({ scope: { scope: "sender", address: "nobody@example.com" } })).toBe(0);
  expect(api.deleteMessages({ scope: { scope: "all" } })).toBe(1);
  expect(api.listMessages({ query: { cursor: null, limit: 10 } })).toEqual([]);
});

test("deleteMessages rejects bad scopes", () => {
  expect(errorKind(() => api.deleteMessages({ scope: { scope: "messages", ids: [] } }))).toBe(
    "invalid_input",
  );
  const many = Array.from({ length: 501 }, () => LEGIT);
  expect(errorKind(() => api.deleteMessages({ scope: { scope: "messages", ids: many } }))).toBe(
    "invalid_input",
  );
  expect(errorKind(() => api.deleteMessages({ scope: { scope: "sender", address: " " } }))).toBe(
    "invalid_input",
  );
  expect(
    errorKind(() => api.deleteMessages({ scope: { scope: "sender", address: "a".repeat(321) } })),
  ).toBe("invalid_input");
});

test("sender scope matches a bare address too", () => {
  const bare = createDemoBackend({ storage, emitDone: () => undefined });
  expect(
    bare.deleteMessages({ scope: { scope: "sender", address: "dana.lee@contoso.example" } }),
  ).toBe(1);
});

test("getHex windows the raw message", () => {
  const w = api.getHex({
    request: { id: PHISH, source: { target: "raw_eml" }, first_row: 0, rows: 2 },
  }) as { total_size: number; rows: { offset: number; hex: string; ascii: string }[] };
  expect(w.total_size).toBe(new TextEncoder().encode(phishingCase.rawEml).length);
  expect(w.rows).toHaveLength(2);
  expect(w.rows[1]?.offset).toBe(16);
  expect(w.rows[0]?.hex.split(" ")).toHaveLength(16);
  expect(w.rows[0]?.ascii).toBe(phishingCase.rawEml.slice(0, 16).replace(/[^\x20-\x7e]/g, "."));
});

test("getHex stops at the end, shows an attachment, and validates", () => {
  const att = api.getHex({
    request: {
      id: PHISH,
      source: { target: "attachment", id: ATTACHMENT },
      first_row: 0,
      rows: 256,
    },
  }) as { rows: { ascii: string; hex: string }[] };
  expect(att.rows.map((r) => r.ascii).join("")).toContain("Synthetic demo");
  const past = api.getHex({
    request: { id: PHISH, source: { target: "raw_eml" }, first_row: 99999, rows: 1 },
  }) as { rows: unknown[] };
  expect(past.rows).toEqual([]);
  const ctl = api.getHex({
    request: { id: PHISH, source: { target: "raw_eml" }, first_row: 0, rows: 1 },
  }) as { rows: { ascii: string }[] };
  expect(ctl.rows[0]?.ascii).toBeTypeOf("string");
  const req = (over: object) => ({
    request: { id: PHISH, source: { target: "raw_eml" as const }, first_row: 0, rows: 1, ...over },
  });
  expect(errorKind(() => api.getHex(req({ rows: 0 })))).toBe("invalid_input");
  expect(errorKind(() => api.getHex(req({ rows: 257 })))).toBe("invalid_input");
  expect(errorKind(() => api.getHex(req({ first_row: -1 })))).toBe("invalid_input");
  expect(errorKind(() => api.getHex(req({ first_row: 0.5 })))).toBe("invalid_input");
  expect(errorKind(() => api.getHex(req({ id: "0".repeat(64) })))).toBe("not_found");
  expect(errorKind(() => api.getHex(req({ source: { target: "attachment", id: "nope" } })))).toBe(
    "not_found",
  );
});

test("checkUrl strips the query and records the lookup", () => {
  const r = api.checkUrl({ id: PHISH, linkIndex: 0 }) as {
    indicator: string;
    kind: string;
    malicious: number;
  };
  expect(r).toMatchObject({ indicator: "https://contoso-hr-portal.test/login", kind: "url" });
  expect(r.malicious).toBeGreaterThan(0);
  api.checkUrl({ id: PHISH, linkIndex: 0 });
  expect((api.getReport({ id: PHISH }) as { reputation: unknown[] }).reputation).toHaveLength(1);
  const clean = api.checkUrl({ id: LEGIT, linkIndex: 0 }) as { malicious: number };
  expect(clean.malicious).toBe(0);
});

test("checkUrl validates", () => {
  expect(errorKind(() => api.checkUrl({ id: PHISH, linkIndex: 99 }))).toBe("invalid_input");
  expect(errorKind(() => api.checkUrl({ id: PHISH, linkIndex: -1 }))).toBe("invalid_input");
  expect(errorKind(() => api.checkUrl({ id: "0".repeat(64), linkIndex: 0 }))).toBe("not_found");
});

test("getHex highlights magic bytes in the first attachment row only", () => {
  const w = api.getHex({
    request: { id: PHISH, source: { target: "attachment", id: ATTACHMENT }, first_row: 0, rows: 2 },
  }) as { rows: { highlights: { start: number; len: number }[] }[] };
  expect(w.rows[0]?.highlights).toEqual([{ start: 0, len: 5 }]);
  expect(w.rows[1]?.highlights).toEqual([]);
  const raw = api.getHex({
    request: { id: PHISH, source: { target: "raw_eml" }, first_row: 0, rows: 1 },
  }) as { rows: { highlights: unknown[] }[] };
  expect(raw.rows[0]?.highlights).toEqual([]);
});

test("saveAttachmentZip validates the attachment", () => {
  expect(api.saveAttachmentZip({ id: PHISH, attachment: ATTACHMENT })).toBe(true);
  expect(errorKind(() => api.saveAttachmentZip({ id: PHISH, attachment: "nope" }))).toBe(
    "not_found",
  );
});

test("uploadAttachment answers by hash; unknown attachment is not found", () => {
  const r = api.uploadAttachment({ id: PHISH, attachment: ATTACHMENT }) as {
    kind: string;
    indicator: string;
  };
  expect(r).toMatchObject({
    kind: "file_hash",
    indicator: phishingCase.report.report.document.attachments[0]?.sha256,
  });
  api.uploadAttachment({ id: PHISH, attachment: ATTACHMENT });
  expect((api.getReport({ id: PHISH }) as { reputation: unknown[] }).reputation).toHaveLength(1);
  expect(errorKind(() => api.uploadAttachment({ id: PHISH, attachment: "nope" }))).toBe(
    "not_found",
  );
});

test("exportReport succeeds for known ids and writes nothing", () => {
  expect(api.exportReport({ id: PHISH, format: "json" })).toBeNull();
  expect(errorKind(() => api.exportReport({ id: "0".repeat(64), format: "json" }))).toBe(
    "not_found",
  );
  expect(storage.length).toBe(0);
});

test("setVtKey returns the last four characters and stores nothing", () => {
  expect(api.setVtKey({ key: `  ${"k".repeat(60)}5678  ` })).toBe("5678");
  expect(storage.length).toBe(0);
  for (const key of ["", "   ", "has space", "a".repeat(129), "ключ"]) {
    expect(errorKind(() => api.setVtKey({ key }))).toBe("invalid_input");
  }
});

test("settings default, persist in storage, and validate", () => {
  expect(api.getSettings()).toEqual(DEFAULT_SETTINGS);
  const next = { ...DEFAULT_SETTINGS, auto_lock_minutes: 0, reputation_auto_hash: false };
  expect(api.setSettings({ settings: next })).toBeNull();
  expect(api.getSettings()).toEqual(next);
  // A second backend on the same storage sees it (settings, unlike cases, survive a reload).
  expect(createDemoBackend({ storage }).getSettings()).toEqual(next);
});

test("setSettings rejects out-of-range and unknown fields", () => {
  const bad = (s: object) => errorKind(() => api.setSettings({ settings: s as never }));
  expect(bad({ ...DEFAULT_SETTINGS, auto_lock_minutes: 1441 })).toBe("invalid_input");
  expect(
    bad({ ...DEFAULT_SETTINGS, retention: { ...DEFAULT_SETTINGS.retention, raw_email_days: 0 } }),
  ).toBe("invalid_input");
  expect(bad({ ...DEFAULT_SETTINGS, extra: 1 })).toBe("invalid_input");
  expect(bad({ ...DEFAULT_SETTINGS, header_groups: [{ name: "", headers: [] }] })).toBe(
    "invalid_input",
  );
  expect(bad({ ...DEFAULT_SETTINGS, header_groups: [{ name: "G", headers: ["bad:name"] }] })).toBe(
    "invalid_input",
  );
  expect(
    bad({ ...DEFAULT_SETTINGS, header_groups: Array(33).fill({ name: "G", headers: [] }) }),
  ).toBe("invalid_input");
  expect(api.getSettings()).toEqual(DEFAULT_SETTINGS);
});

test("corrupt stored settings fall back to defaults", () => {
  storage.setItem("ea.demo.settings", "{not json");
  expect(api.getSettings()).toEqual(DEFAULT_SETTINGS);
  storage.setItem(
    "ea.demo.settings",
    JSON.stringify({ ...DEFAULT_SETTINGS, auto_lock_minutes: -5 }),
  );
  expect(api.getSettings()).toEqual(DEFAULT_SETTINGS);
  const throwing = {
    ...storage,
    getItem: () => {
      throw new Error("denied");
    },
  } as Storage;
  expect(createDemoBackend({ storage: throwing }).getSettings()).toEqual(DEFAULT_SETTINGS);
});

test("every command of the bindings has a handler", () => {
  expect(Object.keys(api).sort()).toEqual(
    [
      "appInfo",
      "importMessages",
      "listMessages",
      "getReport",
      "getSafeBody",
      "reanalyse",
      "setUserVerdict",
      "setNote",
      "setLabels",
      "deleteMessages",
      "getHeaders",
      "getHex",
      "checkUrl",
      "uploadAttachment",
      "saveAttachmentZip",
      "exportReport",
      "setVtKey",
      "getSettings",
      "setSettings",
    ].sort(),
  );
});
