import { Outlet } from "@tanstack/react-router";
import { Inbox, Settings, Users } from "lucide-react";
import { AppNav, type NavItem } from "@/components/AppNav";
import { useVersionLabel } from "@/hooks/use-version-label";

const NAV: readonly NavItem[] = [
  { to: "/", label: "Inbox", icon: Inbox },
  { to: "/accounts", label: "Accounts", icon: Users },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Layout() {
  const versionLabel = useVersionLabel();
  return (
    <div className="flex h-screen bg-background text-foreground">
      <AppNav items={NAV} versionLabel={versionLabel} />
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
