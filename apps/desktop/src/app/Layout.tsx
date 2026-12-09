import { Outlet } from "@tanstack/react-router";
import { CaseMenu } from "@/components/CaseMenu";
import { CaseTabs } from "@/components/CaseTabs";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TopBar } from "@/components/TopBar";
import { useCaseTabs } from "@/hooks/use-case-tabs";
import { useTheme } from "@/hooks/use-theme";

export function Layout() {
  const caseTabs = useCaseTabs();
  const { theme, setTheme } = useTheme();
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <TopBar
        logo={<CaseMenu inCase={caseTabs !== null} />}
        tabs={caseTabs ? <CaseTabs id={caseTabs.id} tabs={caseTabs.tabs} /> : undefined}
        themeToggle={<ThemeToggle theme={theme} onChange={setTheme} />}
      />
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
