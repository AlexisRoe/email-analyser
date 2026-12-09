import { z } from "zod";
import type { Settings } from "@/ipc/bindings";

const KEY = "ea.demo.settings";

// Limits mirror the Rust validation in src-tauri/src/commands/settings.rs.
const days = z.number().int().min(1).max(3650);
const headerName = z
  .string()
  .max(128)
  .regex(/^[\x21-\x39\x3b-\x7e]+$/);
const groupName = z
  .string()
  .min(1)
  .max(64)
  // biome-ignore lint/suspicious/noControlCharactersInRegex: rejects control characters
  .regex(/^[^\x00-\x1f\x7f]+$/);

const settingsSchema = z.strictObject({
  retention: z.strictObject({
    raw_email_days: days,
    reports_days: days,
    sanitised_body_days: days,
    reputation_cache_hours: z
      .number()
      .int()
      .min(1)
      .max(24 * 365),
    siem_queue_days: days,
    logs_days: days,
  }),
  auto_lock_minutes: z
    .number()
    .int()
    .min(0)
    .max(24 * 60),
  reputation_auto_hash: z.boolean(),
  reputation_auto_domain: z.boolean(),
  header_groups: z
    .array(z.strictObject({ name: groupName, headers: z.array(headerName).max(64) }))
    .max(32),
});

export const DEFAULT_SETTINGS: Settings = {
  retention: {
    raw_email_days: 30,
    reports_days: 180,
    sanitised_body_days: 7,
    reputation_cache_hours: 24,
    siem_queue_days: 7,
    logs_days: 14,
  },
  auto_lock_minutes: 15,
  reputation_auto_hash: true,
  reputation_auto_domain: true,
  header_groups: [
    {
      name: "Authentication",
      headers: ["Authentication-Results", "Received-SPF", "DKIM-Signature", "ARC-Seal"],
    },
    { name: "Routing", headers: ["Received", "X-Originating-IP"] },
    { name: "Identity", headers: ["From", "Reply-To", "Return-Path", "To", "Message-ID"] },
    {
      name: "Reply & forward",
      headers: ["In-Reply-To", "References", "Resent-From", "Resent-To", "Resent-Date"],
    },
    {
      name: "Newsletter & bulk",
      headers: ["List-Unsubscribe", "List-Unsubscribe-Post", "List-Id", "Precedence"],
    },
    {
      name: "Security scanners",
      headers: [
        "X-Forefront-Antispam-Report",
        "X-Microsoft-Antispam",
        "X-MS-Exchange-Organization-SCL",
        "X-MS-Exchange-Organization-AuthAs",
        "X-Spam-Status",
      ],
    },
    { name: "Mail client", headers: ["X-Mailer", "User-Agent"] },
  ],
};

export function isValidSettings(value: unknown): value is Settings {
  return settingsSchema.safeParse(value).success;
}

/** Settings live in `localStorage`, which is untrusted input: anything invalid falls back to defaults. */
export function loadSettings(storage: Storage): Settings {
  try {
    const raw = storage.getItem(KEY);
    if (raw === null) return structuredClone(DEFAULT_SETTINGS);
    const parsed: unknown = JSON.parse(raw);
    return isValidSettings(parsed) ? parsed : structuredClone(DEFAULT_SETTINGS);
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(storage: Storage, settings: Settings): void {
  storage.setItem(KEY, JSON.stringify(settings));
}
