import {
  useAccounts,
  useConnectAccount,
  useDisconnectAccount,
  useIntegrations,
} from "@/ipc/queries";
import { formatDateTime } from "@/lib/format";
import { runAction } from "@/lib/run-action";
import { PROVIDERS, type Provider } from "@/lib/settings";
import { strings } from "@/lib/strings";
import type { AccountCardData } from "./AccountCard";

const t = strings.accounts;

/** One card per provider: connected account (if any), whether a client ID is set, actions. */
export function useAccountsPage() {
  const accounts = useAccounts();
  const integrations = useIntegrations();
  const connect = useConnectAccount();
  const disconnect = useDisconnectAccount();
  const cards: AccountCardData[] = PROVIDERS.map((provider) => {
    const account = accounts.data?.find((a) => a.provider === provider) ?? null;
    return {
      provider,
      hasClientId: Boolean(integrations.data?.[`${provider}_client_id`]),
      account: account
        ? {
            id: account.id,
            address: account.address,
            since: formatDateTime(account.connected_at) ?? "",
            needsReauth: account.needs_reauth,
          }
        : null,
    };
  });
  return {
    cards,
    loadFailed: accounts.isError,
    busy: connect.isPending || disconnect.isPending,
    connect: (provider: Provider) =>
      runAction(() => connect.mutateAsync(provider), t.connectedToast, t.failed),
    disconnect: (id: string) =>
      runAction(() => disconnect.mutateAsync(id), t.disconnected, t.failed),
  };
}
