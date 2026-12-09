import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { renderAt } from "@/test-utils";
import { CaseMenu } from "./CaseMenu";

test("outside a case the logo links to All cases", async () => {
  await renderAt("/settings", <CaseMenu />);
  expect(await screen.findByRole("link", { name: "Email Analyser" })).toHaveAttribute("href", "/");
});

test("in a case the logo opens the panel and close hides it", async () => {
  await renderAt(
    "/case/abc/body",
    <CaseMenu>
      {(close) => (
        <button type="button" onClick={close}>
          Close menu
        </button>
      )}
    </CaseMenu>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Case menu" }));
  fireEvent.click(await screen.findByRole("button", { name: "Close menu" }));
  expect(screen.queryByRole("button", { name: "Close menu" })).not.toBeInTheDocument();
});
