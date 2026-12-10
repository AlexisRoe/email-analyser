import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/** Fresh Query client per test: no retries, no shared cache. */
export function queryWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { render } from "@testing-library/react";

/** Renders `ui` at `path` inside a memory router with the shell's route paths (empty pages). */
export async function renderAt(path: string, ui: ReactNode) {
  const rootRoute = createRootRoute({
    component: () => (
      <>
        {ui}
        <Outlet />
      </>
    ),
  });
  const paths = [
    "/",
    "/settings",
    "/accounts",
    "/case/$id/dashboard",
    "/case/$id/body",
    "/case/$id/headers",
    "/case/$id/attachments",
    "/case/$id/iocs",
  ];
  const routes = paths.map((p) => createRoute({ getParentRoute: () => rootRoute, path: p }));
  const router = createRouter({
    routeTree: rootRoute.addChildren(routes),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(<RouterProvider router={router} />);
  await router.load();
  return router;
}

/** jsdom has no `matchMedia`; `dark` sets the OS preference. */
export function mockMatchMedia(dark: boolean) {
  const listeners = new Set<() => void>();
  const state = { dark };
  window.matchMedia = ((query: string) => ({
    get matches() {
      return state.dark && query.includes("dark");
    },
    media: query,
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  })) as unknown as typeof window.matchMedia;
  return {
    setDark(v: boolean) {
      state.dark = v;
      for (const l of listeners) l();
    },
  };
}
