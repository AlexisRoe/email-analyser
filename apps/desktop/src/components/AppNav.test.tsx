import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { Inbox, Settings } from "lucide-react";
import { expect, test } from "vitest";
import { AppNav, type NavItem } from "./AppNav";

const ITEMS: readonly NavItem[] = [
  { to: "/", label: "Inbox", icon: Inbox },
  { to: "/settings", label: "Settings", icon: Settings },
];

function renderAt(path: string, versionLabel: string | null) {
  const rootRoute = createRootRoute({
    component: () => <AppNav items={ITEMS} versionLabel={versionLabel} />,
  });
  const routes = ["/", "/settings"].map((p) =>
    createRoute({ getParentRoute: () => rootRoute, path: p }),
  );
  const router = createRouter({
    routeTree: rootRoute.addChildren(routes),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(<RouterProvider router={router} />);
}

test("links every item and marks only the current page", async () => {
  renderAt("/settings", "v1 · rules v0");
  const settings = await screen.findByRole("link", { name: "Settings" });
  expect(settings).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Inbox" })).not.toHaveAttribute("aria-current");
  expect(screen.getByText("v1 · rules v0")).toBeInTheDocument();
});

test("renders the app title as a heading", async () => {
  renderAt("/", null);
  expect(await screen.findByRole("heading", { name: "Email Analyser" })).toBeInTheDocument();
});
