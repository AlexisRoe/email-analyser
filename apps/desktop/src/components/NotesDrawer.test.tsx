import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { Label, Note } from "@/lib/case-menu";
import { NotesDrawer } from "./NotesDrawer";

const NOTES: Note[] = [
  { id: "n2", created: "2026-12-10T09:30:00Z", text: "**Blocked** sender" },
  { id: "n1", created: "2026-12-09T08:00:00Z", text: "- reported\n- `x-header`" },
];

function setup(over: { notes?: Note[] | null; labels?: Label[] } = {}) {
  const fns = {
    onAdd: vi.fn(async () => true),
    onDelete: vi.fn(),
    onLabels: vi.fn(),
    onUserVerdict: vi.fn(),
  };
  render(
    <NotesDrawer
      notes={over.notes === undefined ? NOTES : over.notes}
      labels={over.labels ?? [{ name: "Urgent", color: "red" }]}
      userVerdict={null}
      busy={false}
      {...fns}
    />,
  );
  return fns;
}

const open = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

test("button shows the count and opens the drawer with rendered notes, newest first", () => {
  setup();
  open(/Open verdict, notes and labels \(2 notes\)/);
  const dialog = screen.getByRole("dialog", { name: "Verdict, notes & labels" });
  // Direct children only: a note's own Markdown list has items too.
  const items = [...within(dialog).getByRole("list", { name: "Saved notes" }).children];
  expect(items).toHaveLength(2);
  expect(items[0]?.querySelector("strong")).toHaveTextContent("Blocked");
  expect(items[1]?.querySelector("code")).toHaveTextContent("x-header");
});

test("add: toolbar formats, ⌘↵ adds, draft clears, preview renders", async () => {
  const fns = setup({ notes: [] });
  open(/Open verdict, notes and labels/);
  expect(screen.getByText("No notes yet.")).toBeInTheDocument();
  const box = screen.getByRole("textbox", { name: "New note" }) as HTMLTextAreaElement;
  expect(screen.getByRole("button", { name: "Add note" })).toBeDisabled();
  fireEvent.change(box, { target: { value: "call HR" } });
  box.setSelectionRange(0, 4);
  fireEvent.click(screen.getByRole("button", { name: "Bold (⌘B)" }));
  expect(box.value).toBe("**call** HR");
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Preview" }));
  expect(screen.getByText("call").tagName).toBe("STRONG");
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Write" }));
  const again = screen.getByRole("textbox", { name: "New note" });
  fireEvent.keyDown(again, { key: "Enter", metaKey: true });
  await waitFor(() => expect(fns.onAdd).toHaveBeenCalledWith("**call** HR"));
  await waitFor(() => expect(again).toHaveValue(""));
});

test("draft is capped at 10000 characters", () => {
  setup({ notes: [] });
  open(/Open verdict, notes and labels/);
  fireEvent.change(screen.getByRole("textbox", { name: "New note" }), {
    target: { value: "x".repeat(10_050) },
  });
  expect(screen.getByText("10000 / 10000")).toBeInTheDocument();
});

test("delete asks once, cancel keeps the note", () => {
  const fns = setup();
  open(/Open verdict, notes and labels/);
  const [first] = screen.getAllByRole("button", { name: "Delete note" });
  if (!first) throw new Error("no delete button");
  fireEvent.click(first);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(fns.onDelete).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole("button", { name: "Delete note" })[0] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(fns.onDelete).toHaveBeenCalledWith("n2");
});

test("labels can be added and removed, duplicates refused", () => {
  const fns = setup();
  open(/Open verdict, notes and labels/);
  const input = screen.getByRole("textbox", { name: "Label name" });
  fireEvent.change(input, { target: { value: "urgent" } });
  expect(screen.getByRole("button", { name: "Add label" })).toBeDisabled();
  fireEvent.change(input, { target: { value: "Follow up" } });
  fireEvent.click(screen.getByRole("radio", { name: "Green" }));
  fireEvent.click(screen.getByRole("button", { name: "Add label" }));
  expect(fns.onLabels).toHaveBeenCalledWith([
    { name: "Urgent", color: "red" },
    { name: "Follow up", color: "green" },
  ]);
  fireEvent.click(screen.getByRole("button", { name: "Remove label Urgent" }));
  expect(fns.onLabels).toHaveBeenLastCalledWith([]);
});

test("loading notes", () => {
  setup({ notes: null });
  open(/Open verdict, notes and labels$/);
  expect(screen.getByText("Loading notes…")).toBeInTheDocument();
});

test("verdict sits first and sets the analyst's verdict", () => {
  const fns = setup();
  open(/Open verdict, notes and labels/);
  const dialog = screen.getByRole("dialog");
  const first = dialog.querySelector("h3");
  expect(first).toHaveTextContent("Your verdict");
  fireEvent.click(screen.getByRole("radio", { name: "Spam" }));
  expect(fns.onUserVerdict).toHaveBeenCalledWith("spam");
});
