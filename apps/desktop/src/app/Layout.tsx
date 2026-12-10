import { Outlet } from "@tanstack/react-router";
import { CaseMenu } from "@/components/CaseMenu";
import { CaseTabs } from "@/components/CaseTabs";
import { DemoBadge } from "@/components/DemoBadge";
import { TopBar } from "@/components/TopBar";
import { useCaseTabs } from "@/hooks/use-case-tabs";
import { useDemoMode } from "@/hooks/use-demo-mode";
import { useTheme } from "@/hooks/use-theme";
import { CaseMenuConnected } from "./CaseMenuConnected";

export function Layout() {
  const caseTabs = useCaseTabs();
  useTheme(); // keeps `.dark` in sync on every page
  const demo = useDemoMode();
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <TopBar
        logo={caseTabs ? <CaseMenuConnected id={caseTabs.id} /> : <CaseMenu />}
        badge={
          demo.enabled ? (
            <DemoBadge onExit={demo.locked ? undefined : () => demo.setEnabled(false)} />
          ) : undefined
        }
        tabs={caseTabs ? <CaseTabs id={caseTabs.id} tabs={caseTabs.tabs} /> : undefined}
      />
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
