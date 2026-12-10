import { Outlet, useMatchRoute } from "@tanstack/react-router";
import { Settings, Users } from "lucide-react";
import { CaseTabs } from "@/components/CaseTabs";
import { DemoBadge } from "@/components/DemoBadge";
import { PageNav } from "@/components/PageNav";
import { TopBar } from "@/components/TopBar";
import { useCaseTabs } from "@/hooks/use-case-tabs";
import { useDemoMode } from "@/hooks/use-demo-mode";
import { useMenuCase } from "@/hooks/use-menu-case";
import { useTheme } from "@/hooks/use-theme";
import { strings } from "@/lib/strings";
import { AppMenuConnected } from "./AppMenuConnected";
import { CaseMenuConnected } from "./CaseMenuConnected";
import { NotesDrawerConnected } from "./NotesDrawerConnected";

export function Layout() {
  const caseTabs = useCaseTabs();
  useTheme(); // keeps `.dark` in sync on every page
  const demo = useDemoMode();
  const matchRoute = useMatchRoute();
  const onSettings = matchRoute({ to: "/settings" }) !== false;
  const onAccounts = matchRoute({ to: "/accounts" }) !== false;
  const menuCase = useMenuCase(caseTabs?.id ?? null);
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <TopBar
        logo={menuCase ? <CaseMenuConnected id={menuCase} /> : <AppMenuConnected />}
        badge={
          demo.enabled ? (
            <DemoBadge onExit={demo.locked ? undefined : () => demo.setEnabled(false)} />
          ) : undefined
        }
        tabs={
          caseTabs ? (
            <CaseTabs id={caseTabs.id} tabs={caseTabs.tabs} />
          ) : onSettings ? (
            <PageNav to="/settings" label={strings.nav.settings} icon={Settings} />
          ) : onAccounts ? (
            <PageNav to="/accounts" label={strings.nav.accounts} icon={Users} />
          ) : undefined
        }
        end={caseTabs ? <NotesDrawerConnected id={caseTabs.id} /> : undefined}
      />
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
