import {
  type AppError,
  type AttachmentId,
  events,
  type HexWindow,
  type Label,
  type MessageId,
  type MessageSummary_Serialize,
  type MockCommandHandlers,
  type ReputationEntry,
  type SiemSettings,
  type Status,
  type StoredReport_Serialize,
} from "@/ipc/bindings";
import { DEMO_CASES, type DemoCase, SAMPLE_EML } from "./index";
import {
  clientIdSchema,
  type DemoIntegrations,
  isValidSiem,
  loadIntegrations,
  saveIntegrations,
  tokenSchema,
} from "./integrations";
import { isValidSettings, loadSettings, saveSettings } from "./settings";

// Limits mirror src-tauri (model.rs, commands/*.rs).
const MAX_NOTE_CHARS = 10_000;
const MAX_LABELS = 10;
const MAX_NAME_CHARS = 64;
const MAX_DELETE_IDS = 500;
const MAX_ADDRESS_LEN = 320;
const MAX_HEX_ROWS = 256;
const MAX_LIST = 500;
const MAX_KEY_LEN = 128;
const UUID = /^[0-9a-f-]{36}$/;
/** Made-up mailbox per provider (reserved example domains). */
const DEMO_ADDRESS = { gmail: "analyst@example.com", microsoft: "analyst@example.org" } as const;
const ROW_BYTES = 16;
/** Magic bytes the demo highlights in row 0 of an attachment (the core uses its type sniffer). */
const MAGIC = ["%PDF-", "<html", "PK\u0003\u0004", "\u0089PNG"];

export type DemoBackendOptions = {
  /** Where settings persist. Default: `localStorage`. */
  storage?: Storage;
  /** Simulated analysis time per import or re-analysis. */
  analysisMs?: number;
  /** Announces a finished analysis. Default: the `analysisDone` event. */
  emitDone?: (id: MessageId) => void;
};

type Entry = {
  data: DemoCase;
  status: Status;
};

function fail(kind: Exclude<AppError["kind"], "not_implemented">): never {
  throw { kind } satisfies AppError;
}

function hexId(n: number): MessageId {
  return (0xe0000000 + n).toString(16).repeat(8);
}

function addressOf(from: string): string {
  const match = /<([^>]*)>/.exec(from);
  return (match?.[1] ?? from).trim().toLowerCase();
}

function isValidLabel(l: Label): boolean {
  const len = [...l.name].length;
  // biome-ignore lint/suspicious/noControlCharactersInRegex: rejects control characters
  return len >= 1 && len <= MAX_NAME_CHARS && !/[\x00-\x1f\x7f]/.test(l.name);
}

function defaultEmit(id: MessageId): void {
  // Outside Tauri's event system (plain unit tests) there is nobody to tell.
  events.analysisDone.emit({ id }).catch(() => undefined);
}

/**
 * In-memory stand-in for the whole backend. Pure fixtures: no network, no real storage
 * (only `settings` use `storage`, and only under demo keys). A new backend starts from fresh
 * copies of the fixtures, so reloading the page resets everything.
 */
export function createDemoBackend(options: DemoBackendOptions = {}): MockCommandHandlers {
  const storage = options.storage ?? localStorage;
  const analysisMs = options.analysisMs ?? 1500;
  const emitDone = options.emitDone ?? defaultEmit;
  const entries = new Map<MessageId, Entry>();
  let imports = 0;

  for (const c of DEMO_CASES) entries.set(c.id, { data: structuredClone(c), status: "done" });

  const integrations = (change?: (s: DemoIntegrations) => void): DemoIntegrations => {
    const state = loadIntegrations(storage);
    if (change) {
      change(state);
      saveIntegrations(storage, state);
    }
    return state;
  };
  const isAccountId = (id: string) => UUID.test(id);

  const find = (id: MessageId): Entry => entries.get(id) ?? fail("not_found");
  const findDone = (id: MessageId): Entry => {
    const entry = find(id);
    // The report is stored only when the analysis has finished.
    return entry.status === "done" ? entry : fail("not_found");
  };

  const finishLater = (id: MessageId, entry: Entry) => {
    setTimeout(() => {
      // Deleted while analysing: nothing to finish.
      if (entries.get(id) !== entry) return;
      entry.status = "done";
      entry.data.report.stale = false;
      emitDone(id);
    }, analysisMs);
  };

  const summary = (id: MessageId, e: Entry): MessageSummary_Serialize => {
    const done = e.status === "done";
    const r = e.data.report;
    return {
      id,
      status: e.status,
      verdict: done ? r.report.verdict : "unknown",
      score: done ? r.score : null,
      subject: e.data.subject,
      from: e.data.from,
      date: e.data.date,
      size: new TextEncoder().encode(e.data.rawEml).length,
      user_verdict: r.user_verdict,
      labels: r.labels,
      has_note: r.notes.length > 0,
    };
  };

  const reputation = (
    e: Entry,
    indicator: string,
    kind: ReputationEntry["kind"],
  ): ReputationEntry => {
    const bad = ["phishing", "malicious"].includes(e.data.report.report.verdict);
    const entry: ReputationEntry = {
      indicator,
      kind,
      malicious: bad ? 14 : 0,
      suspicious: bad ? 3 : 0,
      harmless: bad ? 61 : 78,
      checked_at: new Date().toISOString(),
    };
    const list = e.data.report.reputation;
    const at = list.findIndex((x) => x.indicator === indicator && x.kind === kind);
    if (at >= 0) list[at] = entry;
    else list.push(entry);
    return entry;
  };

  const magicLen = (bytes: Uint8Array): number => {
    const head = String.fromCharCode(...bytes.slice(0, 8)).toLowerCase();
    return MAGIC.find((m) => head.startsWith(m.toLowerCase()))?.length ?? 0;
  };

  const hexWindow = (bytes: Uint8Array, firstRow: number, rows: number, magic = 0): HexWindow => {
    const out: HexWindow["rows"] = [];
    for (let row = firstRow; row < firstRow + rows; row++) {
      const offset = row * ROW_BYTES;
      if (offset >= bytes.length) break;
      const chunk = bytes.slice(offset, offset + ROW_BYTES);
      out.push({
        offset,
        hex: [...chunk].map((b) => b.toString(16).padStart(2, "0")).join(" "),
        ascii: [...chunk]
          .map((b) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : "."))
          .join(""),
        highlights: row === 0 && magic > 0 ? [{ start: 0, len: magic }] : [],
      });
    }
    return { total_size: bytes.length, rows: out };
  };

  return {
    appInfo: () => ({ app_version: "demo", engine_version: "demo", rules_version: 0 }),

    importMessages: () => {
      // No file dialog in demo: every import adds the bundled sample message.
      imports += 1;
      const id = hexId(imports);
      const data = structuredClone(DEMO_CASES[0] as DemoCase);
      data.id = id;
      data.rawEml = SAMPLE_EML;
      entries.set(id, { data, status: "analysing" });
      const entry = find(id);
      finishLater(id, entry);
      return [id];
    },

    listMessages: ({ query }) => {
      if (!Number.isInteger(query.limit) || query.limit < 1 || query.limit > MAX_LIST) {
        fail("invalid_input");
      }
      const sorted = [...entries.entries()].sort(([, a], [, b]) =>
        b.data.date.localeCompare(a.data.date),
      );
      // The cursor is the id of the last message of the previous page.
      let start = 0;
      if (query.cursor != null) {
        const at = sorted.findIndex(([id]) => id === query.cursor);
        if (at < 0) fail("invalid_input");
        start = at + 1;
      }
      return sorted.slice(start, start + query.limit).map(([id, e]) => summary(id, e));
    },

    getReport: ({ id }): StoredReport_Serialize => structuredClone(findDone(id).data.report),

    getSafeBody: ({ id }) => findDone(id).data.safeBody,

    reanalyse: ({ id }) => {
      const entry = findDone(id);
      entry.status = "analysing";
      finishLater(id, entry);
      return null;
    },

    setUserVerdict: ({ id, verdict }) => {
      findDone(id).data.report.user_verdict = verdict;
      return null;
    },

    addNote: ({ id, text }) => {
      if (text.trim() === "" || [...text].length > MAX_NOTE_CHARS) fail("invalid_input");
      const note = { id: crypto.randomUUID(), created: new Date().toISOString(), text };
      findDone(id).data.report.notes.unshift(note);
      return structuredClone(note);
    },

    deleteNote: ({ id, note }) => {
      if (!UUID.test(note)) fail("invalid_input");
      const report = findDone(id).data.report;
      if (!report.notes.some((n) => n.id === note)) fail("not_found");
      report.notes = report.notes.filter((n) => n.id !== note);
      return null;
    },

    setLabels: ({ id, labels }) => {
      if (labels.length > MAX_LABELS || !labels.every(isValidLabel)) fail("invalid_input");
      findDone(id).data.report.labels = structuredClone(labels);
      return null;
    },

    deleteMessages: ({ scope }) => {
      let victims: MessageId[];
      if (scope.scope === "all") {
        victims = [...entries.keys()];
      } else if (scope.scope === "account") {
        if (!isAccountId(scope.id)) fail("invalid_input");
        // Demo messages come from files, never from an account: only the account and tokens go.
        integrations((st) => {
          st.accounts = st.accounts.filter((a) => a.id !== scope.id);
        });
        victims = [];
      } else if (scope.scope === "sender") {
        const address = scope.address.trim().toLowerCase();
        if (address === "" || address.length > MAX_ADDRESS_LEN) fail("invalid_input");
        victims = [...entries.entries()]
          .filter(([, e]) => addressOf(e.data.from) === address)
          .map(([id]) => id);
      } else {
        if (scope.ids.length < 1 || scope.ids.length > MAX_DELETE_IDS) fail("invalid_input");
        victims = scope.ids.filter((id) => entries.has(id));
      }
      const unique = new Set(victims);
      for (const id of unique) entries.delete(id);
      return unique.size;
    },

    getHeaders: ({ id }) => structuredClone(findDone(id).data.headers),

    getHex: ({ request }) => {
      if (request.rows < 1 || request.rows > MAX_HEX_ROWS) fail("invalid_input");
      if (!Number.isInteger(request.first_row) || request.first_row < 0) fail("invalid_input");
      const entry = findDone(request.id);
      const encoder = new TextEncoder();
      if (request.source.target === "raw_eml") {
        return hexWindow(encoder.encode(entry.data.rawEml), request.first_row, request.rows);
      }
      const content = entry.data.attachmentContent[request.source.id];
      if (content === undefined) fail("not_found");
      const bytes = encoder.encode(content);
      return hexWindow(bytes, request.first_row, request.rows, magicLen(bytes));
    },

    // No save dialog in demo: validates like the real command and reports "saved".
    saveAttachmentZip: ({ id, attachment }: { id: MessageId; attachment: AttachmentId }) => {
      const entry = findDone(id);
      const found = entry.data.report.report.document.attachments.some((a) => a.id === attachment);
      if (!found) fail("not_found");
      return true;
    },

    checkUrl: ({ id, linkIndex }) => {
      const entry = findDone(id);
      const link = entry.data.report.report.document.ioc.links[linkIndex];
      if (!Number.isInteger(linkIndex) || link === undefined) fail("invalid_input");
      // Same as the real command: the query string is stripped before the lookup.
      const indicator = link.href.split(/[?#]/)[0] ?? link.href;
      return reputation(entry, indicator, "url");
    },

    uploadAttachment: ({ id, attachment }: { id: MessageId; attachment: AttachmentId }) => {
      const entry = findDone(id);
      const found = entry.data.report.report.document.attachments.find((a) => a.id === attachment);
      if (found === undefined) fail("not_found");
      return reputation(entry, found.sha256, "file_hash");
    },

    // Demo has no save dialog and writes nothing.
    exportReport: ({ id }) => {
      findDone(id);
      return null;
    },

    // The key is validated like the real command and then dropped: demo keeps only the hint.
    setVtKey: ({ key }) => {
      const k = key.trim();
      if (k === "" || k.length > MAX_KEY_LEN || !/^[A-Za-z0-9]+$/.test(k)) fail("invalid_input");
      const hint = k.slice(-4);
      integrations((st) => {
        st.vt_key_hint = hint;
      });
      return hint;
    },

    getSettings: () => loadSettings(storage),

    setSettings: ({ settings }) => {
      if (!isValidSettings(settings)) fail("invalid_input");
      saveSettings(storage, settings);
      return null;
    },

    getIntegrations: () => {
      const { accounts: _, ...status } = integrations();
      return status;
    },

    clearVtKey: () => {
      integrations((st) => {
        st.vt_key_hint = null;
      });
      return null;
    },

    setOauthClientId: ({ provider, clientId }) => {
      const id = clientId.trim();
      if (!clientIdSchema.safeParse(id).success) fail("invalid_input");
      integrations((st) => {
        st[`${provider}_client_id`] = id === "" ? null : id;
      });
      return null;
    },

    setSiemSettings: ({ siem }) => {
      if (!isValidSiem(siem)) fail("invalid_input");
      integrations((st) => {
        st.siem = structuredClone(siem);
      });
      return null;
    },

    // Validated like the real command and then dropped: demo keeps only the hint.
    setSiemToken: ({ token }) => {
      const parsed = tokenSchema.safeParse(token);
      if (!parsed.success) fail("invalid_input");
      const hint = parsed.data.slice(-4);
      integrations((st) => {
        st.siem_token_hint = hint;
      });
      return hint;
    },

    // Demo sends nothing; it only checks there is something to send to.
    testSiem: () => {
      if (!integrations().siem.enabled) fail("invalid_input");
      return null;
    },

    previewSiemEvent: () => siemPreview(integrations().siem),

    listAccounts: () => integrations().accounts,

    // No browser sign-in in demo: requires a client ID, then "connects" a made-up mailbox.
    connectAccount: ({ provider }) => {
      const state = integrations();
      if (state[`${provider}_client_id`] === null) fail("invalid_input");
      const existing = state.accounts.find((a) => a.provider === provider);
      if (existing) return existing;
      const account = {
        id: crypto.randomUUID(),
        provider,
        address: DEMO_ADDRESS[provider],
        connected_at: new Date().toISOString(),
        needs_reauth: false,
      };
      integrations((st) => {
        st.accounts.push(account);
      });
      return account;
    },

    disconnectAccount: ({ id }) => {
      if (!isAccountId(id)) fail("invalid_input");
      const before = integrations().accounts.length;
      const after = integrations((st) => {
        st.accounts = st.accounts.filter((a) => a.id !== id);
      });
      if (after.accounts.length === before) fail("not_found");
      return null;
    },

    // Demo has no save dialog and writes nothing.
    exportMyData: () => true,
  };
}

/** Synthetic event with the privacy options applied, shaped like the core's ECS output. */
function siemPreview(siem: SiemSettings): string {
  const event: Record<string, unknown> = {
    "@timestamp": "2026-01-01T09:00:00Z",
    "event.kind": "alert",
    "event.action": "email-analysed",
    "email_analyser.verdict": "phishing",
    "email_analyser.score": 82,
    "email_analyser.findings": ["reply_to_mismatch", "lookalike_domain"],
    "email_analyser.auth": { spf: "fail", dkim: "none", dmarc: "fail" },
  };
  if (siem.fields.indicators) {
    event["file.hash.sha256"] = ["9f2c…e1a0"];
    event["url.registered_domain"] = ["paypa1-secure.example"];
  }
  if (siem.fields.sender_domain_and_date) {
    event["email.from.domain"] = "paypa1-secure.example";
    event["email.origination_timestamp"] = "2026-01-01T08:58:00Z";
  }
  const personal = {
    excluded: null,
    pseudonymised: { from: "hmac:3b1f…77c2", to: "hmac:a90e…0d14", subject: "hmac:5c22…9be1" },
    plain: { from: "billing@paypa1-secure.example", to: "you@example.com", subject: "Invoice" },
  }[siem.fields.personal_data];
  if (personal) {
    event["email.from.address"] = personal.from;
    event["email.to.address"] = personal.to;
    event["email.subject"] = personal.subject;
  }
  return JSON.stringify(event, null, 2);
}
