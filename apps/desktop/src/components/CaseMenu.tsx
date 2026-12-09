import { Link } from "@tanstack/react-router";
import { ChevronDown, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { strings } from "@/lib/strings";

function Logo() {
  return (
    <>
      <Mail aria-hidden="true" className="text-primary" />
      <span className="font-semibold text-lg">{strings.app.name}</span>
    </>
  );
}

/** Logo. On case routes it opens the case menu; elsewhere it links to All cases. */
export function CaseMenu({ inCase }: { inCase: boolean }) {
  if (!inCase) {
    return (
      <Button asChild variant="ghost">
        <Link to="/">
          <Logo />
        </Link>
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" aria-label={strings.nav.caseMenu}>
          <Logo />
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel>{strings.nav.goTo}</DropdownMenuLabel>
        <DropdownMenuItem asChild className="min-h-11 flex-col items-start">
          <Link to="/">
            <span>{strings.nav.allCases}</span>
            <span className="text-muted-foreground text-xs">{strings.nav.allCasesHint}</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-11 flex-col items-start">
          <Link to="/settings">
            <span>{strings.nav.settings}</span>
            <span className="text-muted-foreground text-xs">{strings.nav.settingsHint}</span>
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
