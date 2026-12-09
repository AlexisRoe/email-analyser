import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export type NavItem = { to: "/" | "/accounts" | "/settings"; label: string; icon: LucideIcon };

type AppNavProps = { items: readonly NavItem[]; versionLabel: string | null };

/** Side navigation: app title, page links, version footer. */
export function AppNav({ items, versionLabel }: AppNavProps) {
  return (
    <nav
      aria-label="Main"
      className="flex w-56 shrink-0 flex-col border-sidebar-border border-r bg-sidebar p-4 text-sidebar-foreground"
    >
      <h1 className="px-3 font-semibold text-lg">Email Analyser</h1>
      <Separator className="my-4" />
      <ul className="flex-1 space-y-1">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Button
              asChild
              variant="ghost"
              className="w-full justify-start data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground"
            >
              <Link to={to} activeOptions={{ exact: true }}>
                <Icon aria-hidden="true" />
                {label}
              </Link>
            </Button>
          </li>
        ))}
      </ul>
      <p className="px-3 text-muted-foreground text-xs">{versionLabel}</p>
    </nav>
  );
}
