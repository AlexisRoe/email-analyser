import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { AccountsPage } from "../features/accounts/AccountsPage";
import { InboxPage } from "../features/inbox/InboxPage";
import { MessagePage } from "../features/message-view/MessagePage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { Layout } from "./Layout";

const rootRoute = createRootRoute({ component: Layout });

const inboxRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: InboxPage,
});
const messageRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/messages/$id",
  component: MessagePage,
});
const accountsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/accounts",
  component: AccountsPage,
});
const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsPage,
});

const routeTree = rootRoute.addChildren([inboxRoute, messageRoute, accountsRoute, settingsRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
