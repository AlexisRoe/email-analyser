import type { AuthStatus, Label, LabelColor, UserVerdict, Verdict } from "@/ipc/bindings";

export type { AuthStatus, Label, LabelColor, UserVerdict, Verdict };

/** UI-shaped data of the case menu, built by `hooks/use-case-menu.ts`. */
export type CaseMenuData = {
  subject: string;
  from: string;
  to: string;
  date: string;
  file: string;
  size: number | null;
  sha256: string;
  spf: AuthStatus | null;
  dkim: AuthStatus | null;
  dmarc: AuthStatus | null;
  attachments: number;
  links: number;
  score: number;
  verdict: Verdict;
  risks: number;
  cautions: number;
  userVerdict: UserVerdict | null;
  note: string;
  labels: Label[];
};
