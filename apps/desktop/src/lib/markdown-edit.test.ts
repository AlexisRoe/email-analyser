import { expect, test } from "vitest";
import { applyFormat } from "./markdown-edit";

test("inline formats wrap the selection and keep it selected", () => {
  expect(applyFormat("a bc d", 2, 4, "bold")).toEqual({ value: "a **bc** d", start: 4, end: 6 });
  expect(applyFormat("x", 1, 1, "italic")).toEqual({ value: "x**", start: 2, end: 2 });
  expect(applyFormat("run", 0, 3, "code")).toEqual({ value: "`run`", start: 1, end: 4 });
});

test("block formats prefix every selected line", () => {
  expect(applyFormat("a\nb\nc", 0, 3, "bullet").value).toBe("- a\n- b\nc");
  expect(applyFormat("a\nb", 0, 3, "numbered").value).toBe("1. a\n2. b");
  expect(applyFormat("one\ntwo", 5, 5, "heading")).toEqual({
    value: "one\n## two",
    start: 8,
    end: 8,
  });
});
