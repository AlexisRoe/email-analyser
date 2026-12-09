import { Link } from "@tanstack/react-router";
import { ChevronDown, Mail } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { strings } from "@/lib/strings";

function Logo() {
  return (
    <>
      <Mail aria-hidden="true" className="text-primary" />
      <span className="font-semibold text-lg">{strings.app.name}</span>
    </>
  );
}

type CaseMenuProps = {
  /** Panel content; `null` outside a case. Receives a `close` callback. */
  children?: (close: () => void) => ReactNode;
};

/** Logo. In a case it opens the case menu panel; elsewhere it links to All cases. */
export function CaseMenu({ children }: CaseMenuProps) {
  const [open, setOpen] = useState(false);
  if (!children) {
    return (
      <Button asChild variant="ghost">
        <Link to="/">
          <Logo />
        </Link>
      </Button>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" aria-label={strings.nav.caseMenu}>
          <Logo />
          <ChevronDown aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(60rem,95vw)] p-0">
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  );
}
