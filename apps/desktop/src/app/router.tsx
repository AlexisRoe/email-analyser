import { createRootRoute, createRoute, createRouter, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { AccountsPage } from "@/features/accounts/AccountsPage";
import { AttachmentsPage } from "@/features/case/AttachmentsPage";
import { BodyPage } from "@/features/case/BodyPage";
import { DashboardPage } from "@/features/case/DashboardPage";
import { HeadersPage } from "@/features/case/HeadersPage";
import { IocsPage } from "@/features/case/IocsPage";
import { InboxPage } from "@/features/inbox/InboxPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { Layout } from "./Layout";

const rootRoute = createRootRoute({ component: Layout });

const casesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: InboxPage,
});
const caseRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/case/$id",
  params: { parse: (raw) => ({ id: z.string().min(1).max(128).parse(raw.id) }) },
});
const caseIndexRoute = createRoute({
  getParentRoute: () => caseRoute,
  path: "/",
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/case/$id/body", params });
  },
});
const dashboardRoute = createRoute({
  getParentRoute: () => caseRoute,
  path: "dashboard",
  component: DashboardPage,
});
const bodyRoute = createRoute({
  getParentRoute: () => caseRoute,
  path: "body",
  component: BodyPage,
});
const headersRoute = createRoute({
  getParentRoute: () => caseRoute,
  path: "headers",
  component: HeadersPage,
});
const attachmentsRoute = createRoute({
  getParentRoute: () => caseRoute,
  path: "attachments",
  component: AttachmentsPage,
});
const iocsRoute = createRoute({
  getParentRoute: () => caseRoute,
  path: "iocs",
  component: IocsPage,
});
const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsPage,
});
const accountsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/accounts",
  component: AccountsPage,
});

const routeTree = rootRoute.addChildren([
  casesRoute,
  caseRoute.addChildren([
    caseIndexRoute,
    dashboardRoute,
    headersRoute,
    bodyRoute,
    attachmentsRoute,
    iocsRoute,
  ]),
  settingsRoute,
  accountsRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
