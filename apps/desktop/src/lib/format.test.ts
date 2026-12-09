import { expect, test } from "vitest";
import { formatCaseDate, formatDateTime, formatSize } from "./format";

test("case dates: today, other days, missing or invalid", () => {
  const now = new Date(2026, 11, 9, 15, 0);
  expect(formatCaseDate(new Date(2026, 11, 9, 14, 2).toISOString(), now)).toBe("Today 14:02");
  expect(formatCaseDate(new Date(2026, 10, 30, 8, 0).toISOString(), now)).toBe("30 Nov 2026");
  expect(formatCaseDate(null, now)).toBe("");
  expect(formatCaseDate("nope", now)).toBe("");
});

test("date and time; sizes", () => {
  expect(formatDateTime(new Date(2026, 11, 2, 8, 14).toISOString())).toBe("2 Dec 2026, 08:14");
  expect(formatDateTime(null)).toBeNull();
  expect(formatDateTime("nope")).toBeNull();
  expect(formatSize(812)).toBe("812 B");
  expect(formatSize(14540)).toBe("14.2 KB");
});
