import { z } from "zod";
import type { Account, IntegrationStatus_Serialize, SiemSettings } from "@/ipc/bindings";

const KEY = "ea.demo.integrations";

// Limits mirror the Rust validation in src-tauri/src/commands/integrations.rs.
const MAX_CLIENT_ID_LEN = 256;
const MAX_HOST_LEN = 253;
const MAX_URL_LEN = 2048;
const MAX_TOKEN_LEN = 4096;

export const clientIdSchema = z
  .string()
  .max(MAX_CLIENT_ID_LEN)
  .regex(/^[A-Za-z0-9._-]*$/);

export const hostSchema = z
  .string()
  .min(1)
  .max(MAX_HOST_LEN)
  .regex(/^[A-Za-z0-9][A-Za-z0-9.-]*$/);

export const httpsUrlSchema = z
  .string()
  .max(MAX_URL_LEN)
  .regex(/^https:\/\/[^/?#@\s]+([/?#]\S*)?$/)
  .refine((u) => [...u].every((c) => c >= "!" && c <= "~"));

export const tokenSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_TOKEN_LEN)
  .regex(/^[!-~]+$/);

const targetSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("file") }),
  z.strictObject({
    kind: z.literal("syslog"),
    host: hostSchema,
    port: z.number().int().min(1).max(65535),
  }),
  z.strictObject({ kind: z.literal("https"), url: httpsUrlSchema }),
]);

const siemSchema = z
  .strictObject({
    enabled: z.boolean(),
    target: targetSchema,
    format: z.enum(["ecs_json", "cef"]),
    fields: z.strictObject({
      indicators: z.boolean(),
      sender_domain_and_date: z.boolean(),
      personal_data: z.enum(["excluded", "pseudonymised", "plain"]),
    }),
    on_reanalysis: z.boolean(),
  })
  .refine((s) => s.format !== "cef" || s.target.kind === "syslog");

const hint = z
  .string()
  .regex(/^[!-~]{1,4}$/)
  .nullable();

const stateSchema = z.strictObject({
  vt_key_hint: hint,
  gmail_client_id: clientIdSchema.min(1).nullable(),
  microsoft_client_id: clientIdSchema.min(1).nullable(),
  siem: siemSchema,
  siem_token_hint: hint,
  accounts: z
    .array(
      z.strictObject({
        id: z.uuid(),
        provider: z.enum(["gmail", "microsoft"]),
        address: z.string().max(320),
        connected_at: z.string().max(64),
        needs_reauth: z.boolean(),
      }),
    )
    .max(16),
});

/** Integrations plus connected accounts, as the demo keeps them. Hints only, never secrets. */
export type DemoIntegrations = IntegrationStatus_Serialize & { accounts: Account[] };

export const DEFAULT_SIEM: SiemSettings = {
  enabled: false,
  target: { kind: "file" },
  format: "ecs_json",
  fields: { indicators: true, sender_domain_and_date: true, personal_data: "excluded" },
  on_reanalysis: false,
};

export const DEFAULT_INTEGRATIONS: DemoIntegrations = {
  vt_key_hint: null,
  gmail_client_id: null,
  microsoft_client_id: null,
  siem: DEFAULT_SIEM,
  siem_token_hint: null,
  accounts: [],
};

export function isValidSiem(value: unknown): value is SiemSettings {
  return siemSchema.safeParse(value).success;
}

/** `localStorage` is untrusted input: anything invalid falls back to defaults. */
export function loadIntegrations(storage: Storage): DemoIntegrations {
  try {
    const raw = storage.getItem(KEY);
    if (raw === null) return structuredClone(DEFAULT_INTEGRATIONS);
    const parsed = stateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : structuredClone(DEFAULT_INTEGRATIONS);
  } catch {
    return structuredClone(DEFAULT_INTEGRATIONS);
  }
}

export function saveIntegrations(storage: Storage, state: DemoIntegrations): void {
  storage.setItem(KEY, JSON.stringify(state));
}
