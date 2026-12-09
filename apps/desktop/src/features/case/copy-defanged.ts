import { toast } from "sonner";
import { strings } from "@/lib/strings";

/** Copies a defanged indicator and confirms with a toast. */
export async function copyDefanged(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(strings.body.copied);
  } catch {
    toast.error(strings.body.copyFailed);
  }
}
