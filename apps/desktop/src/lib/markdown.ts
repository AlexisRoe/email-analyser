/**
 * Tiny Markdown subset for case notes: `#`–`###` headings, `-`/`*` and `1.` lists, `>` quotes,
 * fenced code, paragraphs; inline `**bold**`, `*italic*`/`_italic_`, `` `code` ``.
 * Produces a typed tree that `components/Markdown.tsx` renders as React elements: no HTML string
 * is ever built, so `<script>` or `<a href>` in a note stay plain text. Links are not supported.
 */

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "strong"; children: Inline[] }
  | { kind: "em"; children: Inline[] };

export type Block =
  | { kind: "heading"; level: 1 | 2 | 3; children: Inline[] }
  | { kind: "paragraph"; lines: Inline[][] }
  | { kind: "list"; ordered: boolean; items: Inline[][] }
  | { kind: "quote"; lines: Inline[][] }
  | { kind: "code"; text: string };

const HEADING = /^(#{1,3})\s+(.*)$/;
const BULLET = /^\s*[-*]\s+(.*)$/;
const NUMBER = /^\s*\d+[.)]\s+(.*)$/;
const QUOTE = /^>\s?(.*)$/;
const FENCE = /^```/;

/** Splits note text into blocks. Never throws; unknown syntax stays text. */
export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  const at = (n: number) => lines[n] ?? "";
  while (i < lines.length) {
    const line = at(i);
    if (line.trim() === "") {
      i++;
      continue;
    }
    if (FENCE.test(line)) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !FENCE.test(at(i))) body.push(at(i++));
      i++; // closing fence (or end of text)
      blocks.push({ kind: "code", text: body.join("\n") });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      const level = (heading[1]?.length ?? 1) as 1 | 2 | 3;
      blocks.push({ kind: "heading", level, children: parseInline(heading[2] ?? "") });
      i++;
      continue;
    }
    const listOf = (re: RegExp, ordered: boolean) => {
      const items: Inline[][] = [];
      for (let m = re.exec(at(i)); i < lines.length && m; m = re.exec(at(i))) {
        items.push(parseInline(m[1] ?? ""));
        i++;
      }
      blocks.push({ kind: "list", ordered, items });
    };
    if (BULLET.test(line)) {
      listOf(BULLET, false);
      continue;
    }
    if (NUMBER.test(line)) {
      listOf(NUMBER, true);
      continue;
    }
    if (QUOTE.test(line)) {
      const quoted: Inline[][] = [];
      for (let m = QUOTE.exec(at(i)); i < lines.length && m; m = QUOTE.exec(at(i))) {
        quoted.push(parseInline(m[1] ?? ""));
        i++;
      }
      blocks.push({ kind: "quote", lines: quoted });
      continue;
    }
    const para: Inline[][] = [];
    while (i < lines.length && at(i).trim() !== "" && !startsBlock(at(i))) {
      para.push(parseInline(at(i)));
      i++;
    }
    blocks.push({ kind: "paragraph", lines: para });
  }
  return blocks;
}

function startsBlock(line: string): boolean {
  return [FENCE, HEADING, BULLET, NUMBER, QUOTE].some((re) => re.test(line));
}

/** Inline emphasis and code. Unclosed markers stay literal text. */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let plain = "";
  const flush = () => {
    if (plain) out.push({ kind: "text", text: plain });
    plain = "";
  };
  let i = 0;
  while (i < text.length) {
    const rest = text.slice(i);
    if (rest.startsWith("`")) {
      const end = text.indexOf("`", i + 1);
      if (end > i + 1) {
        flush();
        out.push({ kind: "code", text: text.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (rest.startsWith("**")) {
      const end = text.indexOf("**", i + 2);
      if (end > i + 2) {
        flush();
        out.push({ kind: "strong", children: parseInline(text.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    const mark = text[i];
    if (mark === "*" || mark === "_") {
      const end = text.indexOf(mark, i + 1);
      if (end > i + 1 && text[i + 1] !== " ") {
        flush();
        out.push({ kind: "em", children: parseInline(text.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    }
    plain += text[i];
    i++;
  }
  flush();
  return out;
}
