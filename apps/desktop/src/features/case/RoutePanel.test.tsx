import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { RoutePanel } from "./RoutePanel";

test("no hops, no authentication result, no server reports", () => {
  render(<RoutePanel hops={[]} auth={null} checkedAt={null} authHeaders={[]} />);
  expect(screen.getByText("No Received headers.")).toBeInTheDocument();
  expect(screen.getByText("Authentication was not checked for this message.")).toBeInTheDocument();
  expect(screen.queryByText("As reported by the receiving servers")).toBeNull();
});

test("a hop with only a receiving server; auth without a check time", () => {
  render(
    <RoutePanel
      hops={[{ step: 1, from: null, by: "mx.example", with: null, date: null, delay: null }]}
      auth={[{ key: "spf", label: "SPF", status: "permerror", tone: "risk" }]}
      checkedAt={null}
      authHeaders={[]}
    />,
  );
  expect(screen.getByText("mx.example")).toBeInTheDocument();
  expect(screen.queryByText("from")).toBeNull();
  expect(screen.getByText("permanent error")).toBeInTheDocument();
  expect(screen.queryByText(/^Checked/)).toBeNull();
});
