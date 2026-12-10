/** Toolbar edits for the note editor: pure text + selection in, text + selection out. */

export type Format = "bold" | "italic" | "code" | "heading" | "bullet" | "numbered";
export type Edit = { value: string; start: number; end: number };

const WRAP: Partial<Record<Format, string>> = { bold: "**", italic: "*", code: "`" };
const PREFIX: Partial<Record<Format, (n: number) => string>> = {
  heading: () => "## ",
  bullet: () => "- ",
  numbered: (n) => `${n + 1}. `,
};

/** Wraps the selection (inline formats) or prefixes each selected line (block formats). */
export function applyFormat(value: string, start: number, end: number, format: Format): Edit {
  const wrap = WRAP[format];
  if (wrap) {
    const inner = value.slice(start, end);
    return {
      value: value.slice(0, start) + wrap + inner + wrap + value.slice(end),
      start: start + wrap.length,
      end: end + wrap.length,
    };
  }
  const prefix = PREFIX[format] ?? (() => "");
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = value.indexOf("\n", end);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  const block = value
    .slice(lineStart, lineEnd)
    .split("\n")
    .map((line, i) => prefix(i) + line)
    .join("\n");
  const added = block.length - (lineEnd - lineStart);
  return {
    value: value.slice(0, lineStart) + block + value.slice(lineEnd),
    start: start + prefix(0).length,
    end: end + added,
  };
}
