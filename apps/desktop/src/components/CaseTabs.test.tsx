import { screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { renderAt } from "@/test-utils";
import { type CaseTab, CaseTabs } from "./CaseTabs";

const TABS: readonly CaseTab[] = [
  { to: "/case/$id/body", label: "Body", alert: true },
  { to: "/case/$id/headers", label: "Headers", count: 23 },
  { to: "/case/$id/attachments", label: "Attachments" },
  { to: "/case/$id/iocs", label: "IOCs" },
];

test("links tabs to the case, marks the current one, shows counts and the red dot", async () => {
  await renderAt("/case/abc/headers", <CaseTabs id="abc" tabs={TABS} />);
  const headers = await screen.findByRole("link", { name: /Headers/ });
  expect(headers).toHaveAttribute("aria-current", "page");
  expect(headers).toHaveAttribute("href", "/case/abc/headers");
  expect(headers).toHaveTextContent("23");
  const body = screen.getByRole("link", { name: /Body/ });
  expect(body).not.toHaveAttribute("aria-current");
  expect(screen.getByRole("img", { name: "Needs attention" })).toBeInTheDocument();
  expect(screen.getAllByRole("img")).toHaveLength(1);
});
