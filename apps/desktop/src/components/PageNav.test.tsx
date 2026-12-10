import { fireEvent, screen } from "@testing-library/react";
import { Settings } from "lucide-react";
import { expect, test } from "vitest";
import { renderAt } from "@/test-utils";
import { PageNav } from "./PageNav";

test("shows the page as the current tab; Back without history goes home", async () => {
  const router = await renderAt(
    "/settings",
    <PageNav to="/settings" label="Settings" icon={Settings} />,
  );
  const link = await screen.findByRole("link", { name: "Settings" });
  expect(link).toHaveAttribute("aria-current", "page");
  expect(link.querySelector("svg")).not.toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  await screen.findByRole("button", { name: "Back" });
  expect(router.state.location.pathname).toBe("/");
});
