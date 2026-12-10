import type { Label, LabelColor, Note, UserVerdict, Verdict } from "@/ipc/bindings";

export type { Label, LabelColor, Note, UserVerdict, Verdict };

/** UI-shaped data of the case menu, built by `hooks/use-case-menu.ts`. */
export type CaseMenuData = {
  subject: string;
  from: string;
  to: string;
  date: string;
  /** Message-ID header; empty when missing. */
  messageId: string;
  file: string;
  size: number | null;
  score: number;
  verdict: Verdict;
  risks: number;
  cautions: number;
};
