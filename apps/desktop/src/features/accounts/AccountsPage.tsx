import { useDemoMode } from "@/hooks/use-demo-mode";
import { strings } from "@/lib/strings";
import { AccountCard } from "./AccountCard";
import { useAccountsPage } from "./use-accounts-page";

const t = strings.accounts;

export function AccountsPage() {
  const page = useAccountsPage();
  const demo = useDemoMode();
  return (
    <section className="flex flex-col gap-6">
      <h2 className="sr-only">{t.title}</h2>
      <p className="text-muted-foreground text-sm">{t.hint}</p>
      {demo.enabled ? <p className="text-muted-foreground text-sm">{t.demoHint}</p> : null}
      {page.loadFailed ? (
        <p role="alert" className="text-destructive text-sm">
          {t.loadFailed}
        </p>
      ) : null}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {page.cards.map((card) => (
          <AccountCard
            key={card.provider}
            data={card}
            busy={page.busy}
            onConnect={() => page.connect(card.provider)}
            onDisconnect={page.disconnect}
          />
        ))}
      </div>
    </section>
  );
}
