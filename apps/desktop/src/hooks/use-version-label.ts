import { useAppInfo } from "@/ipc/queries";

/** App and rules version for the footer, e.g. `v0.3.0 · rules v1`; `null` until loaded. */
export function useVersionLabel(): string | null {
  const info = useAppInfo();
  return info.data ? `v${info.data.app_version} · rules v${info.data.rules_version}` : null;
}
