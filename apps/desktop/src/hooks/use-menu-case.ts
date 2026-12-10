import { useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import { useMessages } from "@/ipc/queries";
import { useLastCaseStore } from "./use-last-case-store";

/**
 * Case whose menu the logo opens: the open case, or on Settings/Accounts the case the user came
 * from (if it still exists). `null` elsewhere, e.g. reached from the inbox.
 */
export function useMenuCase(caseId: string | null): string | null {
  // The location updates at once on navigation; route matching lags until the load resolves.
  const pathname = useLocation({ select: (l) => l.pathname });
  const standalone = pathname === "/settings" || pathname === "/accounts";
  const { id: lastId, setId } = useLastCaseStore();
  const messages = useMessages();

  useEffect(() => {
    if (caseId) setId(caseId);
    else if (pathname === "/") setId(null);
  }, [caseId, pathname, setId]);

  if (caseId) return caseId;
  if (!standalone || !lastId) return null;
  // Erased meanwhile (Settings → Erase data): fall back to the general menu.
  return messages.data?.some((m) => m.id === lastId) ? lastId : null;
}
