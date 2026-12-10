import {
  useClearVtKey,
  useIntegrations,
  usePreviewSiemEvent,
  useSetOauthClientId,
  useSetSettings,
  useSetSiemSettings,
  useSetSiemToken,
  useSettings,
  useSetVtKey,
  useTestSiem,
} from "@/ipc/queries";
import { runAction } from "@/lib/run-action";
import type { Provider, SiemSettings } from "@/lib/settings";
import { strings } from "@/lib/strings";

const t = strings.settings;

/** VirusTotal key (write-only) and the automatic lookup toggles. */
export function useVirusTotal() {
  const integrations = useIntegrations();
  const settings = useSettings();
  const setKey = useSetVtKey();
  const clearKey = useClearVtKey();
  const setSettings = useSetSettings();
  const current = settings.data;
  return {
    keyHint: integrations.data?.vt_key_hint ?? null,
    autoHash: current?.reputation_auto_hash ?? false,
    autoDomain: current?.reputation_auto_domain ?? false,
    ready: integrations.isSuccess && settings.isSuccess,
    // The key is passed straight to the core and not kept anywhere in the UI.
    saveKey: (key: string) => runAction(() => setKey.mutateAsync(key), t.vt.keySaved, t.saveFailed),
    removeKey: () => runAction(() => clearKey.mutateAsync(), t.vt.keyRemoved, t.saveFailed),
    setAuto: (field: "reputation_auto_hash" | "reputation_auto_domain", on: boolean) => {
      if (!current) return;
      void runAction(
        () => setSettings.mutateAsync({ ...current, [field]: on }),
        t.saved,
        t.saveFailed,
      );
    },
  };
}

/** The user's own OAuth client IDs. */
export function useMailProviders() {
  const integrations = useIntegrations();
  const setClientId = useSetOauthClientId();
  return {
    clientIds: {
      gmail: integrations.data?.gmail_client_id ?? null,
      microsoft: integrations.data?.microsoft_client_id ?? null,
    },
    save: (provider: Provider, clientId: string) =>
      runAction(() => setClientId.mutateAsync({ provider, clientId }), t.saved, t.saveFailed),
  };
}

/** SIEM export settings, the write-only bearer token, test and preview. */
export function useSiem() {
  const integrations = useIntegrations();
  const setSiem = useSetSiemSettings();
  const setToken = useSetSiemToken();
  const test = useTestSiem();
  const preview = usePreviewSiemEvent();
  return {
    siem: integrations.data?.siem ?? null,
    tokenHint: integrations.data?.siem_token_hint ?? null,
    save: (siem: SiemSettings) => runAction(() => setSiem.mutateAsync(siem), t.saved, t.saveFailed),
    saveToken: (token: string) =>
      runAction(() => setToken.mutateAsync(token), t.siem.tokenSaved, t.saveFailed),
    test: () => runAction(() => test.mutateAsync(), t.siem.tested, t.siem.testFailed),
    preview: () => preview.mutate(),
    previewText: preview.data ?? null,
    previewFailed: preview.isError,
  };
}
