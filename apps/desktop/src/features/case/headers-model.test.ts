import { expect, test } from "vitest";
import type { ReceivedHop } from "@/ipc/bindings";
import type { BodyFinding } from "./body-model";
import {
  authChecks,
  detect,
  filterRows,
  formatDuration,
  globMatch,
  groupChips,
  type HeaderField,
  type HeaderFilter,
  lookFor,
  parsePatterns,
  routeHops,
  tableRows,
} from "./headers-model";

const h = (name: string, value: string, group: string | null = null, flag: string | null = null) =>
  ({ name, value, group, flag }) satisfies HeaderField;

const DEFENDER = [
  h("X-MS-Exchange-Organization-SCL", "5"),
  h("X-Forefront-Antispam-Report", "CIP:203.0.113.45;SCL:5;IPV:NLI;SFV:SPM;CAT:PHSH;DIR:INB;"),
  h("X-Microsoft-Antispam", "BCL:0;"),
  h("X-MS-Exchange-Organization-AuthAs", "Anonymous"),
];

const hop = (n: number, date: string, from: string | null = null): ReceivedHop => ({
  hop: n,
  from,
  by: `mx${n}.example`,
  via: null,
  with: "ESMTP",
  id: null,
  for: null,
  envelope_from: null,
  envelope_sender: null,
  date,
  date_utc: date,
  delay_s: n === 0 ? 2 : null,
});

test("Defender headers become a risk card with decoded chips", () => {
  const d = detect(DEFENDER);
  const card = d.cards[0];
  expect(card?.id).toBe("defender");
  expect(card?.tone).toBe("risk");
  expect(card?.title).toBe("Microsoft Defender flagged this as phishing");
  expect(card?.chips.map((c) => `${c.name} · ${c.text}`)).toEqual([
    "SCL 5 · spam",
    "CAT PHSH · phishing",
    "SFV SPM · filtered as spam",
    "BCL 0 · not bulk",
    "IPV NLI · not on an allow list",
    "AuthAs · Anonymous",
  ]);
  expect(card?.headers).toHaveLength(4);
  expect(d.scanner).toEqual({ present: true, verdict: "Microsoft Defender: phishing" });
  expect(d.notFound).toEqual([
    "In-Reply-To / References (reply)",
    "List-* (newsletter & bulk)",
    "Resent-* (forwarded)",
    "Proofpoint",
    "Mimecast",
    "Google Workspace",
    "Barracuda",
    "SpamAssassin",
  ]);
});

test("a scanner without a verdict is neutral; SpamAssassin yes is spam", () => {
  expect(detect([h("X-Spam-Status", "No, score=1.2")]).cards[0]?.tone).toBe("neutral");
  const spam = detect([h("X-Spam-Status", "Yes, score=9.1")]);
  expect(spam.cards[0]?.title).toBe("SpamAssassin flagged this as spam");
  expect(detect([]).scanner).toEqual({ present: false, verdict: null });
});

test("forwarded, newsletter mismatch and reply cards", () => {
  const rows = [
    h("Date", "Wed, 2 Dec 2026 08:00:00 +0000"),
    h("Resent-From", "j.doe@recipient.example"),
    h("Resent-Date", "Wed, 2 Dec 2026 08:28:00 +0000"),
    h("List-Unsubscribe", "<https://x.example/u?u=jdoe>"),
    h("Precedence", "bulk"),
    ...DEFENDER,
  ];
  const d = detect(rows);
  const fwd = d.cards.find((c) => c.id === "forwarded");
  expect(fwd?.tone).toBe("info");
  expect(fwd?.description).toMatch(/^j\.doe@recipient\.example resent the original message on/);
  expect(fwd?.description).toContain("not part of an existing conversation");
  expect(fwd?.chips.find((c) => c.name === "Resent-Date")?.text).toMatch(/28 min later$/);
  const news = d.cards.find((c) => c.id === "newsletter");
  expect(news?.tone).toBe("caution");
  expect(news?.description).toContain("Defender rates it BCL 0 (not bulk) and there is no List-Id");
  expect(news?.chips).toEqual([
    { name: "List-Unsubscribe", text: "contains ?u=jdoe" },
    { name: "Precedence", text: "bulk" },
    { name: "List-Id", text: "missing" },
  ]);
  const reply = detect([h("In-Reply-To", "<a@b>")]).cards[0];
  expect(reply?.id).toBe("reply");
  const list = detect([h("List-Id", "<l.example>"), h("List-Unsubscribe", "<mailto:u@l.example>")]);
  expect(list.cards[0]?.tone).toBe("neutral");
});

test("table rows take the strongest finding's colour; flagged rows default to caution", () => {
  const rows = [h("From", "a@x"), h("Reply-To", "b@y", null, "Other domain"), h("To", "c@x")];
  const f = (n: number, severity: BodyFinding["severity"], idx: number[]) =>
    ({ n, severity, headerIndexes: idx }) as BodyFinding;
  const out = tableRows(rows, [f(1, "verified", [0]), f(2, "risk", [0])]);
  expect(out.map((r) => r.tone)).toEqual(["risk", "caution", null]);
});

const ROWS = tableRows(
  [
    h("Received", "from a", "Routing"),
    h("X-MS-Exchange-Organization-SCL", "5", "Security scanners", "Spam"),
    h("From", "x@evil.example", "Identity"),
    h("X-Mailer", "PHPMailer", null),
    h("Received", "from b evil", "Routing", "No DNS name"),
  ],
  [],
);
const ALL: HeaderFilter = {
  search: "",
  selected: [],
  customs: [],
  flaggedOnly: false,
  sort: "order",
};
const names = (f: Partial<HeaderFilter>) =>
  filterRows(ROWS, { ...ALL, ...f }).map((r) => `${r.index}:${r.name}`);

test("search, groups, custom filters and flagged-only combine", () => {
  expect(names({})).toHaveLength(5);
  expect(names({ search: "EVIL" })).toEqual(["2:From", "4:Received"]);
  expect(names({ selected: ["Routing"] })).toEqual(["0:Received", "4:Received"]);
  expect(names({ selected: ["Routing"], flaggedOnly: true })).toEqual(["4:Received"]);
  expect(names({ selected: ["Routing", "Identity"], search: "evil" })).toEqual([
    "2:From",
    "4:Received",
  ]);
  expect(names({ selected: [""] })).toEqual(["3:X-Mailer"]);
  const custom = { id: "c", label: "X-*", patterns: ["x-*"] };
  expect(names({ customs: [custom], selected: ["c"] })).toEqual([
    "1:X-MS-Exchange-Organization-SCL",
    "3:X-Mailer",
  ]);
  expect(names({ customs: [custom], selected: ["c"], flaggedOnly: true })).toEqual([
    "1:X-MS-Exchange-Organization-SCL",
  ]);
  // A custom filter that exists but is not selected does nothing.
  expect(names({ customs: [custom] })).toHaveLength(5);
});

test("sorts by name, group and flagged first, stable by position", () => {
  expect(names({ sort: "name" })).toEqual([
    "2:From",
    "0:Received",
    "4:Received",
    "3:X-Mailer",
    "1:X-MS-Exchange-Organization-SCL",
  ]);
  expect(names({ sort: "group" })[4]).toBe("3:X-Mailer");
  expect(names({ sort: "flagged" }).slice(0, 2)).toEqual([
    "1:X-MS-Exchange-Organization-SCL",
    "4:Received",
  ]);
});

test("group chips count rows, ungrouped last", () => {
  expect(groupChips(ROWS)).toEqual([
    { key: "Routing", label: "Routing", count: 2 },
    { key: "Security scanners", label: "Security scanners", count: 1 },
    { key: "Identity", label: "Identity", count: 1 },
    { key: "", label: "Other", count: 1 },
  ]);
});

test("custom patterns: validated, lower-cased, glob without regex", () => {
  expect(parsePatterns(" X-MS-*, x-spam-* ")).toEqual(["x-ms-*", "x-spam-*"]);
  expect(parsePatterns("")).toBeNull();
  expect(parsePatterns("bad:name")).toBeNull();
  expect(parsePatterns("<script>")).toBeNull();
  expect(parsePatterns(Array(17).fill("a").join(","))).toBeNull();
  expect(globMatch("x-ms-*", "X-MS-Exchange-Organization-SCL")).toBe(true);
  expect(globMatch("*-spf", "Received-SPF")).toBe(true);
  expect(globMatch("x-*-scl", "X-MS-Exchange-Organization-SCL")).toBe(true);
  expect(globMatch("x-*-scl", "X-SCL")).toBe(false);
  expect(globMatch("from", "From")).toBe(true);
  expect(globMatch("from", "From2")).toBe(false);
  expect(globMatch("a*b*c", "abc")).toBe(true);
  expect(globMatch("a*b*c", "acb")).toBe(false);
});

test("hops in travel order; auth tones", () => {
  const hops = routeHops([
    hop(0, "Wed, 2 Dec 2026 08:14:09 +0000"),
    hop(1, "Wed, 2 Dec 2026 08:14:02 +0000"),
  ]);
  expect(hops.map((x) => [x.step, x.by, x.delay])).toEqual([
    [1, "mx1.example", null],
    [2, "mx0.example", "2 s"],
  ]);
  expect(authChecks(null)).toBeNull();
  const checks = authChecks({
    spf: "fail",
    dkim: "pass",
    dmarc: "temperror",
    arc: "none",
    checked_at: "2026-12-02T08:14:10Z",
  });
  expect(checks?.map((c) => `${c.label}:${c.tone}`)).toEqual([
    "SPF:risk",
    "DKIM:verified",
    "DMARC:caution",
    "ARC:caution",
  ]);
});

test("what to look for: domains, auth, reverse DNS, date and scanners", () => {
  const rows = [
    h(
      "Received",
      "from mx.example (mx.example [198.51.100.1]) by in.example; Wed, 2 Dec 2026 08:14:09 +0000",
    ),
    h(
      "Received",
      "from relay7.example (unknown [203.0.113.45]) by mx.example; Wed, 2 Dec 2026 08:14:00 +0000",
    ),
    h("Return-Path", "<bounce@relay7.example>"),
    h("From", '"Payroll" <payroll@northwind.example>'),
    h("Reply-To", "hr@other.example"),
    h("Date", "Wed, 2 Dec 2026 08:13:59 +0000"),
  ];
  const items = lookFor(
    rows,
    [hop(0, "Wed, 2 Dec 2026 08:14:09 +0000"), hop(1, "Wed, 2 Dec 2026 08:14:00 +0000")],
    { spf: "fail", dkim: "none", dmarc: "fail", arc: "fail", checked_at: "" },
    { present: true, verdict: "Microsoft Defender: phishing" },
  );
  expect(items.map((i) => [i.id, i.tone, i.result])).toEqual([
    ["domains", "risk", "3 domains"],
    ["auth", "risk", "SPF and DMARC fail, DKIM none"],
    ["rdns", "caution", "None"],
    ["date", "verified", "1 s apart"],
    ["scanners", "risk", "Microsoft Defender: phishing"],
  ]);
  const clean = lookFor(
    [h("From", "a@x.example"), h("Received", "from a (mail.x.example [1.2.3.4]) by b")],
    [],
    { spf: "pass", dkim: "pass", dmarc: "pass", arc: "none", checked_at: "" },
    { present: false, verdict: null },
  );
  expect(clean.map((i) => [i.id, i.tone, i.result])).toEqual([
    ["domains", "verified", "1 domain"],
    ["auth", "verified", "all pass"],
    ["rdns", "verified", "mail.x.example"],
    ["scanners", "neutral", "no scanner headers"],
  ]);
  expect(lookFor([], [], null, { present: true, verdict: null }).map((i) => i.result)).toEqual([
    "not checked",
    "not flagged",
  ]);
});

test("durations", () => {
  expect(formatDuration(1.4)).toBe("1 s");
  expect(formatDuration(-1680)).toBe("28 min");
  expect(formatDuration(7200)).toBe("2 h");
});

test("Defender variants: report-only scores, spam without category, clean, unknown codes", () => {
  const reportOnly = detect([h("X-Forefront-Antispam-Report", "SCL:6;BCL:5;SFV:SKS;")]);
  expect(reportOnly.cards[0]?.chips.map((c) => `${c.name} · ${c.text}`)).toEqual([
    "SCL 6 · spam",
    "SFV SKS · marked spam before filtering",
    "BCL 5 · bulk",
  ]);
  expect(reportOnly.cards[0]?.title).toBe("Microsoft Defender flagged this as spam");
  const clean = detect([
    h("X-Forefront-Antispam-Report", "SCL:1;CAT:NONE;SFV:NSPM;CAT2:x;IPV:XYZ"),
  ]);
  expect(clean.cards[0]?.tone).toBe("neutral");
  expect(clean.cards[0]?.chips.at(-1)).toEqual({ name: "IPV XYZ", text: "XYZ" });
  const odd = detect([
    h("X-Forefront-Antispam-Report", "SCL:-1;CAT:ZZZ;SFV:QQ;"),
    h("X-Microsoft-Antispam", "BCL:9"),
  ]);
  expect(odd.cards[0]?.chips.map((c) => c.text)).toEqual(["skipped", "ZZZ", "QQ", "high bulk"]);
  expect(detect([h("X-MS-Exchange-Organization-SCL", "3")]).cards[0]?.chips[0]?.text).toBe("low");
  expect(detect([h("X-MS-Exchange-Organization-SCL", "8")]).cards[0]?.chips[0]?.text).toBe(
    "high-confidence spam",
  );
  expect(detect([h("X-Microsoft-Antispam", "BCL:2")]).cards[0]?.chips[0]?.text).toBe("low bulk");
  expect(detect([h("X-MS-Exchange-Organization-Network-Message-Id", "x")]).cards[0]?.chips).toEqual(
    [],
  );
});

test("forwarded and newsletter variants", () => {
  const fwd = detect([
    h("Resent-Sender", "x".repeat(80)),
    h("Resent-Date", "not a date"),
    h("References", "<a@b>"),
  ]).cards.find((c) => c.id === "forwarded");
  expect(fwd?.description).toMatch(/^x{59}… resent the original message\. The original/);
  expect(fwd?.description).not.toContain("conversation");
  expect(fwd?.chips[1]).toEqual({ name: "Resent-Date", text: "not a date" });
  const noDate = detect([
    h("X-Forwarded-To", "a@b"),
    h("Resent-Date", "Wed, 2 Dec 2026 08:28:00 +0000"),
  ]);
  const card = noDate.cards.find((c) => c.id === "forwarded");
  expect(card?.description).toMatch(/^Someone resent the original message on /);
  expect(card?.chips[1]?.text).not.toContain("later");
  const news = detect([h("List-Unsubscribe", "<mailto:u@l.example>"), h("List-Id", "<l>")])
    .cards[0];
  expect(news?.chips[0]).toEqual({ name: "List-Unsubscribe", text: "present" });
  const onlyPrecedence = detect([h("Precedence", "list")]).cards[0];
  expect(onlyPrecedence?.chips.map((c) => c.name)).toEqual(["Precedence", "List-Id"]);
  expect(detect([h("Precedence", "first-class")]).cards).toEqual([]);
});

test("group sort puts ungrouped last; hops tolerate missing fields", () => {
  const rows = tableRows([h("A", "1"), h("B", "2", "G"), h("C", "3"), h("D", "4", "G")], []);
  const f: HeaderFilter = {
    search: "",
    selected: [],
    customs: [],
    flaggedOnly: false,
    sort: "group",
  };
  expect(filterRows(rows, f).map((r) => r.name)).toEqual(["B", "D", "A", "C"]);
  expect(routeHops([{ hop: 0, delay_s: 0 } as ReceivedHop])).toEqual([
    { step: 1, from: null, by: null, with: null, date: null, delay: "0 s" },
  ]);
});

test("what to look for: softer results", () => {
  const items = lookFor(
    [
      h("From", "a@Mail.Example."),
      h("Reply-To", "b@mail.example"),
      h("Received", "by mx.example; Wed, 2 Dec 2026 08:14:09 +0000"),
      h("Date", "Wed, 2 Dec 2026 07:00:00 +0000"),
    ],
    [hop(0, "Wed, 2 Dec 2026 08:14:09 +0000")],
    { spf: "neutral", dkim: "pass", dmarc: "none", arc: "pass", checked_at: "" },
    { present: false, verdict: null },
  );
  expect(items.map((i) => [i.id, i.tone, i.result])).toEqual([
    ["domains", "verified", "1 domain"],
    ["auth", "caution", "SPF neutral, DMARC none"],
    ["rdns", "caution", "None"],
    ["date", "caution", "1 h apart"],
    ["scanners", "neutral", "no scanner headers"],
  ]);
});

test("glob and domain edge cases", () => {
  expect(globMatch("x-*-y-*", "x-a-b")).toBe(false);
  expect(
    lookFor([h("From", "undisclosed-recipients:;")], [], null, { present: false, verdict: null })[0]
      ?.id,
  ).toBe("auth");
});
