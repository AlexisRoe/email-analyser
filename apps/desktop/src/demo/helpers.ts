import type { Header_Serialize, HeaderRow_Serialize } from "@/ipc/bindings";

/** Header row: `[name, value, group?, flag?]`. */
export type HeaderSpec = readonly [
  name: string,
  value: string,
  group?: string | undefined,
  flag?: string | undefined,
];

export function headerRows(specs: readonly HeaderSpec[]): HeaderRow_Serialize[] {
  return specs.map(([name, value, group, flag]) => ({
    name,
    value,
    group: group ?? null,
    flag: flag ?? null,
  }));
}

export function parsedHeaders(rows: readonly HeaderRow_Serialize[]): Header_Serialize[] {
  return rows.map(({ name, value }) => ({ name, value, raw_b64: null }));
}

export type MimePart = { headers: string[]; body: string };

/** Assembles a raw `.eml`: CRLF line endings, optional multipart body. */
export function buildEml(
  rows: readonly HeaderRow_Serialize[],
  parts: readonly MimePart[],
  boundary: string,
): string {
  const head = rows.map((r) => `${r.name}: ${r.value}`).join("\r\n");
  const body = parts
    .map((p) => `--${boundary}\r\n${p.headers.join("\r\n")}\r\n\r\n${p.body}`)
    .join("\r\n");
  return `${head}\r\n\r\n${body}\r\n--${boundary}--\r\n`;
}

export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Base64 of an ASCII string, wrapped at 76 columns like real mail. */
export function base64Lines(ascii: string): string {
  return (btoa(ascii).match(/.{1,76}/g) ?? []).join("\r\n");
}
