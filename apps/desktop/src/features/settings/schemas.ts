// Zod schemas for the Settings forms. They catch typos early; the core re-validates every value.
import { z } from "zod";
import type { HeaderGroup, RetentionValues, SiemSettings } from "@/lib/settings";
import { strings } from "@/lib/strings";

const t = strings.settings;

export const vtKeySchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, t.vt.keyInvalid)
    .max(128, t.vt.keyInvalid)
    .regex(/^[A-Za-z0-9]+$/, t.vt.keyInvalid),
});

export const tokenSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, t.siem.tokenInvalid)
    .max(4096, t.siem.tokenInvalid)
    .regex(/^[!-~]+$/, t.siem.tokenInvalid),
});

export const clientIdSchema = z.object({
  clientId: z
    .string()
    .trim()
    .max(256, t.mail.invalid)
    .regex(/^[A-Za-z0-9._-]*$/, t.mail.invalid),
});

/** Concept doc ranges (Privacy and retention), inside the core's limits. */
export const RETENTION_FIELDS = [
  { key: "raw_email_days", min: 1, max: 365, unit: "days" },
  { key: "reports_days", min: 7, max: 1825, unit: "days" },
  { key: "sanitised_body_days", min: 1, max: 30, unit: "days" },
  { key: "reputation_cache_hours", min: 1, max: 720, unit: "hours" },
  { key: "siem_queue_days", min: 1, max: 30, unit: "days" },
  { key: "logs_days", min: 1, max: 90, unit: "days" },
  { key: "auto_lock_minutes", min: 0, max: 480, unit: "minutes" },
] as const satisfies readonly {
  key: keyof RetentionValues;
  min: number;
  max: number;
  unit: keyof typeof t.privacy.units;
}[];

const bounded = (min: number, max: number) =>
  z
    .number(t.privacy.outOfRange(min, max))
    .int(t.privacy.outOfRange(min, max))
    .min(min, t.privacy.outOfRange(min, max))
    .max(max, t.privacy.outOfRange(min, max));

export const retentionSchema = z.object(
  Object.fromEntries(RETENTION_FIELDS.map((f) => [f.key, bounded(f.min, f.max)])) as Record<
    keyof RetentionValues,
    z.ZodNumber
  >,
);

const HEADER = /^[!-9;-~]+$/;
const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== "");

export const headerGroupsSchema = z.object({
  groups: z
    .array(
      z.object({
        name: z
          .string()
          .trim()
          .min(1, t.groups.nameInvalid)
          .max(64, t.groups.nameInvalid)
          // biome-ignore lint/suspicious/noControlCharactersInRegex: rejects control characters
          .regex(/^[^\x00-\x1f\x7f]+$/, t.groups.nameInvalid),
        headers: z
          .string()
          .refine(
            (text) =>
              lines(text).length <= 64 &&
              lines(text).every((h) => h.length <= 128 && HEADER.test(h)),
            t.groups.headersInvalid,
          ),
      }),
    )
    .max(32, t.groups.tooMany),
});

export type HeaderGroupsForm = z.infer<typeof headerGroupsSchema>;

export function toGroupsForm(groups: readonly HeaderGroup[]): HeaderGroupsForm {
  return { groups: groups.map((g) => ({ name: g.name, headers: g.headers.join("\n") })) };
}

export function fromGroupsForm(form: HeaderGroupsForm): HeaderGroup[] {
  return form.groups.map((g) => ({ name: g.name.trim(), headers: lines(g.headers) }));
}

export const siemSchema = z
  .object({
    enabled: z.boolean(),
    kind: z.enum(["file", "syslog", "https"]),
    host: z.string().trim(),
    port: z.number(),
    url: z.string().trim(),
    format: z.enum(["ecs_json", "cef"]),
    indicators: z.boolean(),
    senderDomain: z.boolean(),
    personal: z.enum(["excluded", "pseudonymised", "plain"]),
    onReanalysis: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "syslog") {
      const hostOk =
        v.host.length >= 1 && v.host.length <= 253 && /^[A-Za-z0-9][A-Za-z0-9.-]*$/.test(v.host);
      if (!hostOk) ctx.addIssue({ code: "custom", path: ["host"], message: t.siem.hostInvalid });
      if (!Number.isInteger(v.port) || v.port < 1 || v.port > 65535) {
        ctx.addIssue({ code: "custom", path: ["port"], message: t.siem.portInvalid });
      }
    }
    if (
      v.kind === "https" &&
      !(v.url.length <= 2048 && /^https:\/\/[^/?#@\s]+([/?#][!-~]*)?$/.test(v.url))
    ) {
      ctx.addIssue({ code: "custom", path: ["url"], message: t.siem.urlInvalid });
    }
    if (v.format === "cef" && v.kind !== "syslog") {
      ctx.addIssue({ code: "custom", path: ["format"], message: t.siem.cefOnlySyslog });
    }
  });

export type SiemForm = z.infer<typeof siemSchema>;

const DEFAULT_SYSLOG_PORT = 6514;

export function toSiemForm(s: SiemSettings): SiemForm {
  return {
    enabled: s.enabled,
    kind: s.target.kind,
    host: s.target.kind === "syslog" ? s.target.host : "",
    port: s.target.kind === "syslog" ? s.target.port : DEFAULT_SYSLOG_PORT,
    url: s.target.kind === "https" ? s.target.url : "",
    format: s.format,
    indicators: s.fields.indicators,
    senderDomain: s.fields.sender_domain_and_date,
    personal: s.fields.personal_data,
    onReanalysis: s.on_reanalysis,
  };
}

export function fromSiemForm(f: SiemForm): SiemSettings {
  const target: SiemSettings["target"] =
    f.kind === "syslog"
      ? { kind: "syslog", host: f.host, port: f.port }
      : f.kind === "https"
        ? { kind: "https", url: f.url }
        : { kind: "file" };
  return {
    enabled: f.enabled,
    target,
    format: f.format,
    fields: {
      indicators: f.indicators,
      sender_domain_and_date: f.senderDomain,
      personal_data: f.personal,
    },
    on_reanalysis: f.onReanalysis,
  };
}

export const senderSchema = z.object({
  address: z.email(t.erase.senderInvalid).max(320, t.erase.senderInvalid),
});
