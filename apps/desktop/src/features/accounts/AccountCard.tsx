import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Provider } from "@/lib/settings";
import { strings } from "@/lib/strings";

const t = strings.accounts;

export type AccountCardData = {
  provider: Provider;
  hasClientId: boolean;
  account: { id: string; address: string; since: string; needsReauth: boolean } | null;
};

type AccountCardProps = {
  data: AccountCardData;
  busy: boolean;
  onConnect: () => void;
  onDisconnect: (id: string) => void;
};

/** Connect/disconnect card for one mail provider. */
export function AccountCard({ data, busy, onConnect, onDisconnect }: AccountCardProps) {
  const { provider, account } = data;
  const titleId = `account-${provider}`;
  return (
    <Card role="region" aria-labelledby={titleId}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <h3 id={titleId}>{t.providers[provider]}</h3>
          {account && !account.needsReauth ? (
            <Badge variant="secondary">{t.connected}</Badge>
          ) : null}
        </CardTitle>
        <CardDescription>{t.readOnly(t.scopes[provider])}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        {account ? (
          <>
            <p>
              {t.connectedAs(account.address)}
              {account.since ? ` · ${t.since(account.since)}` : null}
            </p>
            {account.needsReauth ? (
              <p role="alert" className="text-warning">
                {t.needsReauth}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {account.needsReauth ? (
                <Button className="h-11" disabled={busy} onClick={onConnect}>
                  {t.connect}
                </Button>
              ) : null}
              <Button
                variant="outline"
                className="h-11"
                disabled={busy}
                onClick={() => onDisconnect(account.id)}
              >
                {t.disconnect}
              </Button>
            </div>
          </>
        ) : data.hasClientId ? (
          <div>
            <Button className="h-11" disabled={busy} onClick={onConnect}>
              {t.connect}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-muted-foreground">{t.noClientId}</p>
            <Button asChild variant="outline" className="h-11">
              <Link to="/settings" hash="integrations">
                {t.openSettings}
              </Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
