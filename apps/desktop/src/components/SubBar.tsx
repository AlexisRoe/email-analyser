import type { ComponentProps, ReactNode } from "react";
import { TabsList } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type SubBarProps = { children: ReactNode; actions?: ReactNode };

/**
 * Second bar under the top bar: the page's section tabs (left) and actions (right). Same height
 * as the top bar (`box-content min-h-11` + border). Sticks to the top of the scrolling `<main>`;
 * negative margins and `-top-6` cancel `<main>`'s `p-6` (sticky offsets count from inside the
 * padding), so it spans the full width flush under the top bar.
 */
export function SubBar({ children, actions }: SubBarProps) {
  return (
    <div className="sticky -top-6 z-10 -mx-6 -mt-6 box-content flex min-h-11 flex-wrap items-center justify-between gap-3 border-b bg-background px-6">
      {children}
      {actions}
    </div>
  );
}

/**
 * shadcn `TabsList`, `line` variant: no background, the current tab is underlined on the bar's
 * bottom edge like the case tabs in the top bar. Scrolls sideways when the tabs overflow.
 */
export function SubBarTabs({ className, ...props }: ComponentProps<typeof TabsList>) {
  return (
    <TabsList
      variant="line"
      className={cn(
        "h-auto! max-w-full self-stretch overflow-x-auto p-0 *:flex-none *:rounded-none *:px-3 *:after:bottom-0!",
        className,
      )}
      {...props}
    />
  );
}
