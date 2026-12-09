import { toast } from "sonner";
import { strings } from "@/lib/strings";

/** Copies a defanged indicator (or other plain text) and confirms with a toast. */
export async function copyDefanged(
  text: string,
  copied: string = strings.body.copied,
): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(copied);
  } catch {
    toast.error(strings.body.copyFailed);
  }
}
