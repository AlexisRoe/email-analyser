import { expect, test } from "vitest";
import { parseInline, parseMarkdown } from "./markdown";

test("inline: bold, italic, code; unclosed markers stay text", () => {
  expect(parseInline("a **b** *c* _d_ `e`")).toEqual([
    { kind: "text", text: "a " },
    { kind: "strong", children: [{ kind: "text", text: "b" }] },
    { kind: "text", text: " " },
    { kind: "em", children: [{ kind: "text", text: "c" }] },
    { kind: "text", text: " " },
    { kind: "em", children: [{ kind: "text", text: "d" }] },
    { kind: "text", text: " " },
    { kind: "code", text: "e" },
  ]);
  expect(parseInline("2 * 3 and **open")).toEqual([{ kind: "text", text: "2 * 3 and **open" }]);
  expect(parseInline("`**not bold**`")).toEqual([{ kind: "code", text: "**not bold**" }]);
});

test("blocks: headings, lists, quote, code, paragraphs", () => {
  const src = "# Title\nline one\nline two\n\n- a\n* b\n1. x\n2) y\n> quoted\n```\n# raw\n```";
  expect(parseMarkdown(src).map((b) => b.kind)).toEqual([
    "heading",
    "paragraph",
    "list",
    "list",
    "quote",
    "code",
  ]);
  const [h, p, ul, ol, , code] = parseMarkdown(src);
  expect(h).toMatchObject({ level: 1 });
  expect(p).toMatchObject({ lines: [[{ text: "line one" }], [{ text: "line two" }]] });
  expect(ul).toMatchObject({ ordered: false, items: [[{ text: "a" }], [{ text: "b" }]] });
  expect(ol).toMatchObject({ ordered: true, items: [[{ text: "x" }], [{ text: "y" }]] });
  expect(code).toEqual({ kind: "code", text: "# raw" });
});

test("HTML and links are plain text", () => {
  expect(parseMarkdown('<script>alert(1)</script> [x](javascript:1) <a href="y">')).toEqual([
    {
      kind: "paragraph",
      lines: [[{ kind: "text", text: '<script>alert(1)</script> [x](javascript:1) <a href="y">' }]],
    },
  ]);
});

test("unterminated fence and empty input", () => {
  expect(parseMarkdown("```\ncode")).toEqual([{ kind: "code", text: "code" }]);
  expect(parseMarkdown("")).toEqual([]);
  expect(parseMarkdown("####### seven")).toMatchObject([{ kind: "paragraph" }]);
});
