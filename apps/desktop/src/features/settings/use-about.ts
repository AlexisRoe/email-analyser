import { useAppInfo } from "@/ipc/queries";

/** App, engine and rules versions; `null` until loaded. */
export function useAbout() {
  const info = useAppInfo();
  return info.data ?? null;
}
