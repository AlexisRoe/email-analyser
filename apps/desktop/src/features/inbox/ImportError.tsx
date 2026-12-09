import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type ImportErrorProps = { message: string | null };

/** Import failure; renders nothing without a message. */
export function ImportError({ message }: ImportErrorProps) {
  if (message === null) return null;
  return (
    <Alert variant="destructive">
      <CircleAlert aria-hidden="true" />
      <AlertTitle>Import failed</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
