import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { DetectedPanel } from "./DetectedPanel";
import { HeaderFindings } from "./HeaderFindings";

test("nothing detected and nothing left to track", () => {
  render(
    <DetectedPanel
      detected={{ cards: [], notFound: [], scanner: { present: false, verdict: null } }}
    />,
  );
  expect(screen.getByText(/None of the tracked header groups/)).toBeInTheDocument();
  expect(screen.queryByText(/Also tracked/)).toBeNull();
});

test("a card without chips shows only its headers button", () => {
  render(
    <DetectedPanel
      detected={{
        cards: [
          {
            id: "x",
            tone: "neutral",
            kicker: "K",
            title: "T",
            description: "D",
            chips: [],
            headers: [{ name: "X-A", value: "1", group: null, flag: null }],
          },
        ],
        notFound: [],
        scanner: { present: true, verdict: null },
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Show 1 header" }));
  expect(screen.getByText("X-A")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Hide 1 header" }));
  expect(screen.queryByText("X-A")).toBeNull();
});

test("no header findings", () => {
  render(<HeaderFindings findings={[]} onSelect={() => undefined} />);
  expect(screen.getByText("No findings point at headers")).toBeInTheDocument();
  expect(screen.queryByRole("button")).toBeNull();
});
