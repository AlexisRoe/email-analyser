import { screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { renderAt } from "@/test-utils";
import { useCaseTabs } from "./use-case-tabs";

function Probe() {
  const tabs = useCaseTabs();
  return <p>{tabs ? `${tabs.id}:${tabs.tabs.map((t) => t.label).join(",")}` : "none"}</p>;
}

test("returns the case id and the four tabs on a case route", async () => {
  await renderAt("/case/abc/iocs", <Probe />);
  expect(await screen.findByText("abc:Body,Headers,Attachments,IOCs")).toBeInTheDocument();
});

test("returns null elsewhere", async () => {
  await renderAt("/settings", <Probe />);
  expect(await screen.findByText("none")).toBeInTheDocument();
});
