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
  type Status,
  type StoredReport_Serialize,
} from "@/ipc/bindings";
import { DEMO_CASES, type DemoCase, SAMPLE_EML } from "./index";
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
      has_note: (r.note ?? "") !== "",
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

    setNote: ({ id, note }) => {
      if ([...note].length > MAX_NOTE_CHARS) fail("invalid_input");
      findDone(id).data.report.note = note === "" ? null : note;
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

    // The key is validated like the real command and then dropped: demo never stores secrets.
    setVtKey: ({ key }) => {
      const k = key.trim();
      if (k === "" || k.length > MAX_KEY_LEN || !/^[A-Za-z0-9]+$/.test(k)) fail("invalid_input");
      return k.slice(-4);
    },

    getSettings: () => loadSettings(storage),

    setSettings: ({ settings }) => {
      if (!isValidSettings(settings)) fail("invalid_input");
      saveSettings(storage, settings);
      return null;
    },
  };
}
