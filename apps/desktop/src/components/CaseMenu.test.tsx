import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { renderAt } from "@/test-utils";
import { CaseMenu } from "./CaseMenu";

test("outside a case the logo links to All cases", async () => {
  await renderAt("/settings", <CaseMenu inCase={false} />);
  expect(await screen.findByRole("link", { name: "Email Analyser" })).toHaveAttribute("href", "/");
});

test("in a case the logo opens a menu with navigation", async () => {
  await renderAt("/case/abc/body", <CaseMenu inCase />);
  fireEvent.keyDown(await screen.findByRole("button", { name: "Case menu" }), { key: "Enter" });
  expect(await screen.findByRole("menuitem", { name: /All cases/ })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: /Settings/ })).toBeInTheDocument();
});
