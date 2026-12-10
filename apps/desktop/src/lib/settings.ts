import type {
  Account,
  HeaderGroup,
  PersonalData,
  Provider,
  RetentionSettings,
  SiemFormat,
  SiemSettings,
  SiemTarget,
} from "@/ipc/bindings";

export type {
  Account,
  HeaderGroup,
  PersonalData,
  Provider,
  RetentionSettings,
  SiemFormat,
  SiemSettings,
  SiemTarget,
};

export const PROVIDERS = ["gmail", "microsoft"] as const satisfies readonly Provider[];

/** Retention and auto-lock values the Privacy form edits. */
export type RetentionValues = RetentionSettings & { auto_lock_minutes: number };

/** One option of the "erase one message" picker. */
export type MessageOption = { id: string; subject: string };

/** What the erase dialog is about to delete, with a human description. */
export type EraseRequest =
  | { scope: "messages"; id: string; subject: string }
  | { scope: "sender"; address: string }
  | { scope: "account"; id: string; address: string }
  | { scope: "all" };
