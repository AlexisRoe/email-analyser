import type { HeaderRow_Serialize, MessageId, StoredReport_Serialize } from "@/ipc/bindings";

/** One synthetic case. Everything is invented: never derived from a real email. */
export type DemoCase = {
  id: MessageId;
  subject: string;
  /** Display form, e.g. `Name <address>`. */
  from: string;
  /** RFC 3339. */
  date: string;
  report: StoredReport_Serialize;
  headers: HeaderRow_Serialize[];
  /** Already "sanitised" like the engine's output: no scripts, no remote URLs, inert links. */
  safeBody: string;
  rawEml: string;
  /** Attachment id -> raw content (text), for the hex view. */
  attachmentContent: Record<string, string>;
};
