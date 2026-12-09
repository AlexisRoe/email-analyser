import { Outlet } from "@tanstack/react-router";
import { CaseMenu } from "@/components/CaseMenu";
import { CaseTabs } from "@/components/CaseTabs";
import { DemoBanner } from "@/components/DemoBanner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TopBar } from "@/components/TopBar";
import { useCaseTabs } from "@/hooks/use-case-tabs";
import { useDemoMode } from "@/hooks/use-demo-mode";
import { useTheme } from "@/hooks/use-theme";
import { CaseMenuConnected } from "./CaseMenuConnected";

export function Layout() {
  const caseTabs = useCaseTabs();
  const { theme, setTheme } = useTheme();
  const demo = useDemoMode();
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      {demo.enabled ? (
        <DemoBanner onExit={demo.locked ? undefined : () => demo.setEnabled(false)} />
      ) : null}
      <TopBar
        logo={caseTabs ? <CaseMenuConnected id={caseTabs.id} /> : <CaseMenu />}
        tabs={caseTabs ? <CaseTabs id={caseTabs.id} tabs={caseTabs.tabs} /> : undefined}
        themeToggle={<ThemeToggle theme={theme} onChange={setTheme} />}
      />
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
