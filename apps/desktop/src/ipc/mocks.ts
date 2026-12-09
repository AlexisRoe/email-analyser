// Mocked IPC for `just ui` (UI in a plain browser) and Playwright. Never bundled in production:
// main.tsx imports it only when `import.meta.env.EA_MOCK_IPC` is true (vite --mode mock).
import { SAMPLE_CASE_ID } from "@/lib/sample";
import { events, type MessageSummary_Serialize, mockCommands } from "./bindings";

const HOUR = 3_600_000;

function fixture(
  id: string,
  subject: string,
  verdict: MessageSummary_Serialize["verdict"],
  ageHours: number,
  labels: MessageSummary_Serialize["labels"] = [],
): MessageSummary_Serialize {
  return {
    id,
    status: "done",
    verdict,
    score: verdict === "phishing" ? 92 : verdict === "clean" ? 4 : 40,
    subject,
    from: "demo@example.invalid",
    date: new Date(Date.now() - ageHours * HOUR).toISOString(),
    size: 12_345,
    user_verdict: null,
    labels,
    has_note: false,
  };
}

export function installMocks(): void {
  const cases: MessageSummary_Serialize[] = [
    fixture(
      SAMPLE_CASE_ID,
      "Action required: confirm your November payslip details",
      "phishing",
      1,
      [{ name: "payroll", color: "red" }],
    ),
    fixture("b".repeat(64), "Your parcel is on its way", "suspicious", 30),
    fixture("c".repeat(64), "Team lunch on Friday", "clean", 24 * 9, [
      { name: "internal", color: "blue" },
    ]),
  ];
  let imported = 0;
  mockCommands({
    appInfo: () => ({ app_version: "0.2.0-mock", engine_version: "0.2.0", rules_version: 0 }),
    listMessages: () => [...cases].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")),
    importMessages: () => {
      imported += 1;
      const id = imported.toString(16).padStart(64, "d");
      const created = {
        ...fixture(id, `Imported demo email ${imported}`, "unknown", 0),
        status: "analysing" as const,
        score: null,
      };
      cases.push(created);
      setTimeout(() => {
        Object.assign(created, { status: "done", verdict: "suspicious", score: 55 });
        void events.analysisDone.emit({ id });
      }, 1500);
      return [id];
    },
  });
}
