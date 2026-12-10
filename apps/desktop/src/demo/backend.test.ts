import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { AppError, MessageId, MockCommandHandlers } from "@/ipc/bindings";
import { createDemoBackend } from "./backend";
import { DEMO_CASES, phishingCase } from "./index";
import { DEFAULT_SIEM } from "./integrations";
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
  api.addNote({ id: PHISH, text: "x" });
  api.deleteMessages({ scope: { scope: "all" } });
  const fresh = createDemoBackend({ storage, emitDone: () => undefined });
  expect((fresh.listMessages({ query: { cursor: null, limit: 10 } }) as unknown[]).length).toBe(3);
  expect(fresh.getReport({ id: PHISH })).toMatchObject({ notes: [] });
});

test("verdict, notes and labels mutate memory and show in the list", () => {
  api.setUserVerdict({ id: PHISH, verdict: "phishing" });
  const first = api.addNote({ id: PHISH, text: "reported to SOC" }) as { id: string };
  const second = api.addNote({ id: PHISH, text: "**blocked** sender" }) as { id: string };
  expect(first.id).toMatch(/^[0-9a-f-]{36}$/);
  api.setLabels({ id: PHISH, labels: [{ name: "Escalated", color: "red" }] });
  expect(api.getReport({ id: PHISH })).toMatchObject({
    user_verdict: "phishing",
    notes: [{ text: "**blocked** sender" }, { text: "reported to SOC" }],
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
  api.deleteNote({ id: PHISH, note: second.id });
  api.deleteNote({ id: PHISH, note: first.id });
  expect(api.getReport({ id: PHISH })).toMatchObject({ user_verdict: null, notes: [] });
});

test("mutations validate input like the real commands", () => {
  const label = { name: "x", color: "blue" } as const;
  expect(errorKind(() => api.addNote({ id: PHISH, text: "a".repeat(10_001) }))).toBe(
    "invalid_input",
  );
  expect(errorKind(() => api.addNote({ id: PHISH, text: "  \n" }))).toBe("invalid_input");
  expect(errorKind(() => api.deleteNote({ id: PHISH, note: "../x" }))).toBe("invalid_input");
  expect(
    errorKind(() => api.deleteNote({ id: PHISH, note: "123e4567-e89b-12d3-a456-426614174000" })),
  ).toBe("not_found");
  expect(errorKind(() => api.setLabels({ id: PHISH, labels: Array(11).fill(label) }))).toBe(
    "invalid_input",
  );
  expect(errorKind(() => api.setLabels({ id: PHISH, labels: [{ name: "", color: "blue" }] }))).toBe(
    "invalid_input",
  );
  expect(
    errorKind(() => api.setLabels({ id: PHISH, labels: [{ name: "a\nb", color: "blue" }] })),
  ).toBe("invalid_input");
  expect(errorKind(() => api.addNote({ id: "0".repeat(64), text: "x" }))).toBe("not_found");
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

test("setVtKey returns the last four characters and stores only that hint", () => {
  const key = `${"k".repeat(60)}5678`;
  expect(api.setVtKey({ key: `  ${key}  ` })).toBe("5678");
  expect(
    JSON.stringify(
      [...Array(storage.length).keys()].map((i) => storage.getItem(storage.key(i) ?? "")),
    ),
  ).not.toContain(key);
  expect(api.getIntegrations()).toMatchObject({ vt_key_hint: "5678" });
  expect(api.clearVtKey()).toBeNull();
  expect(api.getIntegrations()).toMatchObject({ vt_key_hint: null });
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
      "addNote",
      "deleteNote",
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
      "getIntegrations",
      "clearVtKey",
      "setOauthClientId",
      "setSiemSettings",
      "setSiemToken",
      "testSiem",
      "previewSiemEvent",
      "listAccounts",
      "connectAccount",
      "disconnectAccount",
      "exportMyData",
    ].sort(),
  );
});

test("integrations default to off and persist across backends", () => {
  expect(api.getIntegrations()).toEqual({
    vt_key_hint: null,
    gmail_client_id: null,
    microsoft_client_id: null,
    siem: DEFAULT_SIEM,
    siem_token_hint: null,
  });
  api.setOauthClientId({ provider: "gmail", clientId: " 123-abc.apps.googleusercontent.com " });
  expect(createDemoBackend({ storage }).getIntegrations()).toMatchObject({
    gmail_client_id: "123-abc.apps.googleusercontent.com",
  });
  api.setOauthClientId({ provider: "gmail", clientId: "" });
  expect(api.getIntegrations()).toMatchObject({ gmail_client_id: null });
  expect(errorKind(() => api.setOauthClientId({ provider: "gmail", clientId: "a/b" }))).toBe(
    "invalid_input",
  );
});

test("SIEM settings validate like the core", () => {
  const ok = {
    ...DEFAULT_SIEM,
    enabled: true,
    target: { kind: "https", url: "https://siem.example/hec" },
  } as const;
  expect(api.setSiemSettings({ siem: ok })).toBeNull();
  expect(api.getIntegrations()).toMatchObject({ siem: ok });
  const bad = (siem: object) => errorKind(() => api.setSiemSettings({ siem: siem as never }));
  expect(bad({ ...DEFAULT_SIEM, format: "cef" })).toBe("invalid_input");
  expect(bad({ ...DEFAULT_SIEM, target: { kind: "https", url: "http://x" } })).toBe(
    "invalid_input",
  );
  expect(bad({ ...DEFAULT_SIEM, target: { kind: "https", url: "https://u@x" } })).toBe(
    "invalid_input",
  );
  expect(bad({ ...DEFAULT_SIEM, target: { kind: "syslog", host: "a/b", port: 6514 } })).toBe(
    "invalid_input",
  );
  expect(bad({ ...DEFAULT_SIEM, target: { kind: "syslog", host: "x", port: 0 } })).toBe(
    "invalid_input",
  );
  expect(bad({ ...DEFAULT_SIEM, extra: true })).toBe("invalid_input");
});

test("SIEM token: hint only; test needs export on; preview applies privacy options", () => {
  expect(api.setSiemToken({ token: "secret-token-wxyz" })).toBe("wxyz");
  expect(JSON.stringify(api.getIntegrations())).not.toContain("secret-token");
  expect(errorKind(() => api.setSiemToken({ token: " " }))).toBe("invalid_input");
  expect(errorKind(() => api.testSiem())).toBe("invalid_input");
  api.setSiemSettings({ siem: { ...DEFAULT_SIEM, enabled: true } });
  expect(api.testSiem()).toBeNull();
  const excluded = JSON.parse(api.previewSiemEvent() as string);
  expect(excluded).not.toHaveProperty("email.subject");
  expect(excluded).toHaveProperty("file.hash.sha256");
  api.setSiemSettings({
    siem: {
      ...DEFAULT_SIEM,
      fields: { indicators: false, sender_domain_and_date: false, personal_data: "pseudonymised" },
    },
  });
  const pseudo = JSON.parse(api.previewSiemEvent() as string);
  expect(pseudo["email.subject"]).toMatch(/^hmac:/);
  expect(pseudo).not.toHaveProperty("file.hash.sha256");
  expect(pseudo).not.toHaveProperty("email.from.domain");
});

test("accounts: connect needs a client ID, disconnect and erase remove them", () => {
  expect(api.listAccounts()).toEqual([]);
  expect(errorKind(() => api.connectAccount({ provider: "gmail" }))).toBe("invalid_input");
  api.setOauthClientId({ provider: "gmail", clientId: "abc" });
  const gmail = api.connectAccount({ provider: "gmail" }) as { id: string; address: string };
  expect(gmail.address).toBe("analyst@example.com");
  expect(api.connectAccount({ provider: "gmail" })).toEqual(gmail);
  expect(createDemoBackend({ storage }).listAccounts()).toEqual([gmail]);
  expect(api.disconnectAccount({ id: gmail.id })).toBeNull();
  expect(api.listAccounts()).toEqual([]);
  expect(errorKind(() => api.disconnectAccount({ id: gmail.id }))).toBe("not_found");
  expect(errorKind(() => api.disconnectAccount({ id: "../x" }))).toBe("invalid_input");

  const again = api.connectAccount({ provider: "gmail" }) as { id: string };
  expect(api.deleteMessages({ scope: { scope: "account", id: again.id } })).toBe(0);
  expect(api.listAccounts()).toEqual([]);
  expect(errorKind(() => api.deleteMessages({ scope: { scope: "account", id: "x" } }))).toBe(
    "invalid_input",
  );
});

test("exportMyData reports saved without writing anything", () => {
  expect(api.exportMyData()).toBe(true);
  expect(storage.length).toBe(0);
});

test("corrupt stored integrations fall back to defaults", () => {
  storage.setItem("ea.demo.integrations", JSON.stringify({ vt_key_hint: "toolong" }));
  expect(api.getIntegrations()).toMatchObject({ vt_key_hint: null, siem: DEFAULT_SIEM });
  storage.setItem("ea.demo.integrations", "{");
  expect(api.listAccounts()).toEqual([]);
});
