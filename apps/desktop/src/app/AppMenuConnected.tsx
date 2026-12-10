import { CaseMenu } from "@/components/CaseMenu";
import { MenuPanel } from "@/components/CaseMenuPanel";
import { RecentCases } from "@/components/RecentCases";
import { useRecentCases } from "@/hooks/use-recent-cases";

/** Logo menu outside a case: recent cases, actions disabled. */
export function AppMenuConnected() {
  const recent = useRecentCases();
  return (
    <CaseMenu>
      {(close) => (
        <MenuPanel actions={null} onClose={close}>
          <RecentCases rows={recent.rows} total={recent.total} onNavigate={close} />
        </MenuPanel>
      )}
    </CaseMenu>
  );
}
