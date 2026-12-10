import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { strings } from "@/lib/strings";
import { TAB_LINK } from "./CaseTabs";

type PageNavProps = { to: "/settings" | "/accounts"; label: string; icon: LucideIcon };

/** Top-bar nav for a standalone page: "Back" (to the previous page, else home), then the page as the current tab. */
export function PageNav({ to, label, icon: Icon }: PageNavProps) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  return (
    <nav aria-label={label} className="flex items-center">
      <button
        type="button"
        onClick={() => (canGoBack ? router.history.back() : router.navigate({ to: "/" }))}
        className="flex min-h-11 items-center gap-2 px-3 text-muted-foreground hover:text-foreground focus-visible:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {strings.nav.back}
      </button>
      <Link to={to} className={TAB_LINK}>
        <Icon aria-hidden className="size-4 shrink-0" />
        <span className="ml-2">{label}</span>
      </Link>
    </nav>
  );
}
