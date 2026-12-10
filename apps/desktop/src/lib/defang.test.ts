import { expect, test } from "vitest";
import { defang, defangedIocText, refang } from "./defang";

test("defangs scheme, dots and at-signs", () => {
  expect(defang("https://evil.example/a.php")).toBe("hxxps://evil[.]example/a[.]php");
  expect(defang("HTTP://x.test")).toBe("hxxp://x[.]test");
  expect(defang("a@b.example")).toBe("a[@]b[.]example");
  expect(defang("203.0.113.45")).toBe("203[.]0[.]113[.]45");
});

test("clipboard text has no live indicator and no duplicates", () => {
  const text = defangedIocText({
    links: [{ href: "https://evil.example/x" }, { href: "https://evil.example/x" }],
    domains: [{ domain: "evil.example" }],
    ips: [{ value: "198.51.100.7" }],
    images: [{ src: "cid:logo" }, { src: "https://evil.example/p.gif" }],
  });
  expect(text.split("\n")).toEqual([
    "hxxps://evil[.]example/x",
    "evil[.]example",
    "198[.]51[.]100[.]7",
    "hxxps://evil[.]example/p[.]gif",
  ]);
  expect(text).not.toMatch(/https?:/);
  expect(text).not.toMatch(/[a-z0-9]\.[a-z]/);
});

test("round trip: refang(defang(x)) restores every indicator kind", () => {
  const samples = [
    "https://northwind-pay-verify.example/login?id=88412",
    "http://198.51.100.17/r/pv",
    "ftp://files.example/a.zip",
    "mailto:hr-support@mailbox-relay.test",
    "cid:logo@contoso.example",
    "c0ntoso-hr.test",
    "203.0.113.45",
    "2001:db8::25",
  ];
  for (const s of samples) {
    const d = defang(s);
    expect(d).not.toMatch(/^(https?|ftp):/i);
    expect(d).not.toMatch(/[^[]\.[^\]]/);
    expect(refang(d)).toBe(s);
  }
});

test("refang reverses only the defang markers", () => {
  expect(refang("hxxps://a[.]b/x[@]y")).toBe("https://a.b/x@y");
  expect(refang("a.b [x]")).toBe("a.b [x]");
});
