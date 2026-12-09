import { expect, test } from "vitest";
import type { MessageSummary_Serialize } from "@/ipc/bindings";
import { ANY_LABEL, filterCases, labelNames, NO_FILTERS, toneOf, toRow } from "./cases";

const NOW = new Date("2026-12-09T15:00:00");

function msg(over: Partial<MessageSummary_Serialize>): MessageSummary_Serialize {
  return {
    id: "a".repeat(64),
    status: "done",
    verdict: "clean",
    score: 1,
    subject: "Hello",
    from: "a@example.invalid",
    date: "2026-12-09T14:02:00",
    size: 1,
    user_verdict: null,
    labels: [],
    has_note: false,
    ...over,
  };
}

const phish = msg({
  id: "1",
  verdict: "phishing",
  subject: "Payslip",
  labels: [{ name: "hr", color: "red" }],
});
const clean = msg({ id: "2", verdict: "clean", subject: "Lunch", date: "2026-11-20T10:00:00" });
const sus = msg({
  id: "3",
  verdict: "suspicious",
  subject: "Parcel",
  from: "ship@evil.invalid",
  date: null,
});
const all = [phish, clean, sus];

test("maps verdicts to tones; analyst verdict wins", () => {
  expect(toneOf(phish).tone).toBe("risk");
  expect(toneOf(sus).tone).toBe("caution");
  expect(toneOf(clean).tone).toBe("verified");
  expect(toneOf(msg({ verdict: "unknown" })).tone).toBe("neutral");
  expect(toneOf(msg({ verdict: "phishing", user_verdict: "legitimate" })).tone).toBe("verified");
});

test("filters by verdict, label, date and search", () => {
  const ids = (f: Partial<typeof NO_FILTERS>) =>
    filterCases(all, { ...NO_FILTERS, ...f }, NOW).map((c) => c.id);
  expect(ids({})).toEqual(["1", "2", "3"]);
  expect(ids({ verdict: "risk" })).toEqual(["1"]);
  expect(ids({ label: "hr" })).toEqual(["1"]);
  expect(ids({ label: ANY_LABEL })).toHaveLength(3);
  expect(ids({ date: "today" })).toEqual(["1"]);
  expect(ids({ date: "7d" })).toEqual(["1"]);
  expect(ids({ date: "30d" })).toEqual(["1", "2"]);
  expect(ids({ search: " EVIL " })).toEqual(["3"]);
  expect(ids({ search: "lunch", verdict: "risk" })).toEqual([]);
});

test("lists distinct label names and builds rows with placeholders", () => {
  expect(labelNames([phish, phish, clean])).toEqual(["hr"]);
  const row = toRow(msg({ subject: "  ", date: "2026-12-09T14:02:00" }), NOW);
  expect(row.title).toBe("(no subject)");
  expect(row.dateText).toBe("Today 14:02");
  expect(toRow(clean, NOW).dateText).toBe("20 Nov 2026");
});
