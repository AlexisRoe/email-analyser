import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildSrcDoc, FRAME_CSP, SafeEmailFrame } from "./SafeEmailFrame";

describe("SafeEmailFrame", () => {
  it("renders a fully sandboxed iframe", () => {
    render(<SafeEmailFrame html="<p>hi</p>" title="email" />);
    const frame = screen.getByTitle("email");
    expect(frame.getAttribute("sandbox")).toBe("");
    expect(frame.getAttribute("sandbox")).not.toMatch(/allow-/);
  });

  it("adds a CSP that blocks network access", () => {
    expect(buildSrcDoc("<p>x</p>")).toContain(FRAME_CSP);
    expect(FRAME_CSP).toContain("default-src 'none'");
  });

  it("strips scripts, handlers and javascript: links as a second layer", () => {
    const doc = buildSrcDoc(
      '<p onclick="x()">a</p><script>alert(1)</script><a href="javascript:alert(1)">l</a><img src="https://tracker.example/p.gif">',
    );
    expect(doc).not.toMatch(/<script|onclick|javascript:/i);
  });
});
