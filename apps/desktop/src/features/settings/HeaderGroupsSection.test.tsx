import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { HeaderGroupsSection } from "./HeaderGroupsSection";

const GROUPS = [{ name: "Routing", headers: ["Received", "X-Originating-IP"] }];

test("edits, adds and removes groups; saves header lists", async () => {
  const onSave = vi.fn().mockResolvedValue(true);
  render(<HeaderGroupsSection groups={GROUPS} onSave={onSave} />);
  expect(screen.getByLabelText("Header names")).toHaveValue("Received\nX-Originating-IP");
  fireEvent.click(screen.getByRole("button", { name: "Add group" }));
  const names = screen.getAllByLabelText("Group name");
  fireEvent.change(names[1] as HTMLElement, { target: { value: "Mine" } });
  fireEvent.change(screen.getAllByLabelText("Header names")[1] as HTMLElement, {
    target: { value: " X-One \n\nX-Two" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Remove group Routing" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(onSave).toHaveBeenCalledWith([{ name: "Mine", headers: ["X-One", "X-Two"] }]),
  );
});

test("invalid header name: error, not saved", async () => {
  const onSave = vi.fn();
  render(<HeaderGroupsSection groups={GROUPS} onSave={onSave} />);
  fireEvent.change(screen.getByLabelText("Header names"), { target: { value: "Bad Header:" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText(/Header names only/)).toBeVisible();
  expect(onSave).not.toHaveBeenCalled();
});
