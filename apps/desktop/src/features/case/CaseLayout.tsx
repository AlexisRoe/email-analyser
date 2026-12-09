import { Outlet } from "@tanstack/react-router";
import { strings } from "@/lib/strings";

/** Wraps the four case pages; hosts the "nothing loaded" footer. */
export function CaseLayout() {
  return (
    <>
      <Outlet />
      <footer className="mt-8 text-muted-foreground text-sm">{strings.footer.case}</footer>
    </>
  );
}
