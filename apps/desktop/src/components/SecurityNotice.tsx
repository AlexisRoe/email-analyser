import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type SecurityNoticeProps = { title: string; children: ReactNode };

/** Warning or privacy notice; pass the exact wording from the concept doc (see `lib/notices.ts`). */
export function SecurityNotice({ title, children }: SecurityNoticeProps) {
  return (
    <Alert variant="warning">
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
