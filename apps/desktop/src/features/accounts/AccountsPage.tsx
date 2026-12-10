import { PageHeader } from "@/components/PageHeader";
import { useDemoMode } from "@/hooks/use-demo-mode";
import { strings } from "@/lib/strings";
import { AccountCard } from "./AccountCard";
import { useAccountsPage } from "./use-accounts-page";

const t = strings.accounts;

export function AccountsPage() {
  const page = useAccountsPage();
  const demo = useDemoMode();
  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-4">
      <PageHeader title={t.title} />
      <p className="text-muted-foreground text-sm">{t.hint}</p>
      {demo.enabled ? <p className="text-muted-foreground text-sm">{t.demoHint}</p> : null}
      {page.loadFailed ? (
        <p role="alert" className="text-destructive text-sm">
          {t.loadFailed}
        </p>
      ) : null}
      {page.cards.map((card) => (
        <AccountCard
          key={card.provider}
          data={card}
          busy={page.busy}
          onConnect={() => page.connect(card.provider)}
          onDisconnect={page.disconnect}
        />
      ))}
    </section>
  );
}
