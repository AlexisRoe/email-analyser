import { expect, test } from "vitest";
import { defang, defangedIocText } from "./defang";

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
