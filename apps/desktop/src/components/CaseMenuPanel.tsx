import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { CaseLabels } from "@/components/CaseLabels";
import { CaseNotes } from "@/components/CaseNotes";
import { ScoreRing } from "@/components/ScoreRing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { AuthStatus, CaseMenuData, Label, UserVerdict } from "@/lib/case-menu";
import { formatSize } from "@/lib/format";
import { strings } from "@/lib/strings";

const t = strings.caseMenu;

export type CaseMenuActions = {
  onUserVerdict: (verdict: UserVerdict | null) => void;
  onSaveNote: (note: string) => void;
  onLabels: (labels: Label[]) => void;
  onExport: () => void;
  onCopyIocs: () => void;
  onDownload: () => void;
  onRunAgain: () => void;
  onOpenAnother: () => void;
  onDelete: () => void;
  onClose: () => void;
};

function authBadge(name: string, status: AuthStatus | null) {
  const value = status ?? "none";
  const bad = value === "fail" || value === "softfail" || value === "permerror";
  return (
    <Badge key={name} variant={bad ? "destructive" : "secondary"}>
      {name} {value}
    </Badge>
  );
}

function Row({ label, children, mono }: { label: string; children: string; mono?: boolean }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={mono ? "break-all font-mono" : "break-words"}>{children}</dd>
    </>
  );
}

const ACTIONS = [
  ["onExport", t.exportReport],
  ["onCopyIocs", t.copyIocs],
  ["onDownload", t.downloadEml],
  ["onRunAgain", t.runAgain],
  ["onOpenAnother", t.openAnother],
] as const;

/** Contents of the case menu. Controlled: data and callbacks via props. */
export function CaseMenuPanel({ data, onClose, ...a }: { data: CaseMenuData } & CaseMenuActions) {
  return (
    <MenuPanel actions={a} onClose={onClose}>
      <CaseSummary data={data} {...a} />
    </MenuPanel>
  );
}

type MenuPanelProps = {
  /** Left column. */
  children: ReactNode;
  /** Case actions; `null` outside a case: shown disabled. */
  actions: Omit<CaseMenuActions, "onClose"> | null;
  onClose: () => void;
};

/** Menu layout: content (left), Actions, Go to. */
export function MenuPanel({ children, actions, onClose }: MenuPanelProps) {
  return (
    <div className="grid max-h-[80vh] gap-0 overflow-auto sm:grid-cols-2 lg:grid-cols-[1fr_16rem_16rem]">
      <div className="flex flex-col gap-4 p-6 sm:col-span-2 lg:col-span-1">{children}</div>
      <div className="flex flex-col gap-1 border-t bg-muted/40 p-6 lg:border-s lg:border-t-0">
        <h2 className="mb-2 text-muted-foreground text-sm">{t.actions}</h2>
        {ACTIONS.map(([key, label]) => (
          <Button
            key={key}
            variant="ghost"
            className="justify-start"
            disabled={!actions}
            onClick={actions?.[key]}
          >
            {label}
          </Button>
        ))}
        <Button
          variant="ghost"
          className="justify-start text-destructive"
          disabled={!actions}
          onClick={actions?.onDelete}
        >
          {t.deleteCase}
        </Button>
      </div>
      <div className="flex flex-col gap-1 border-t bg-muted/40 p-6 sm:border-s lg:border-t-0">
        <h2 className="mb-2 text-muted-foreground text-sm">{strings.nav.goTo}</h2>
        <NavLink
          to="/"
          title={strings.nav.allCases}
          hint={strings.nav.allCasesHint}
          onClick={onClose}
        />
        <NavLink
          to="/settings"
          title={strings.nav.settings}
          hint={strings.nav.settingsHint}
          onClick={onClose}
        />
        <NavLink
          to="/accounts"
          title={strings.nav.accounts}
          hint={strings.nav.accountsHint}
          onClick={onClose}
        />
        <Button variant="ghost" className="mt-auto justify-start" onClick={onClose}>
          {strings.nav.closeMenu}
        </Button>
      </div>
    </div>
  );
}

function CaseSummary({
  data,
  ...a
}: { data: CaseMenuData } & Pick<CaseMenuActions, "onUserVerdict" | "onSaveNote" | "onLabels">) {
  const sha = `${data.sha256.slice(0, 4)}…${data.sha256.slice(-4)}`;
  return (
    <>
      <h2 className="text-muted-foreground text-sm">{t.thisEmail}</h2>
      <p className="break-words font-semibold text-xl">{data.subject || t.noSubject}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
        <Row label={t.from} mono>
          {data.from}
        </Row>
        <Row label={t.to} mono>
          {data.to}
        </Row>
        <Row label={t.date}>{data.date}</Row>
        <Row label={t.file} mono>
          {`${data.file}${data.size === null ? "" : ` · ${formatSize(data.size)}`} · SHA-256 ${sha}`}
        </Row>
      </dl>
      <div className="flex flex-wrap gap-2">
        {authBadge("SPF", data.spf)}
        {authBadge("DKIM", data.dkim)}
        {authBadge("DMARC", data.dmarc)}
        <Badge variant="outline">
          {t.attachments(data.attachments)} · {t.links(data.links)}
        </Badge>
      </div>
      <div className="flex flex-wrap items-center gap-6 border-t pt-4">
        <div className="flex items-center gap-3">
          <ScoreRing score={data.score} verdict={data.verdict} label={t.score(data.score)} />
          <div>
            <p className="font-semibold">{strings.verdictText[data.verdict]}</p>
            <p className="text-muted-foreground text-sm">
              {t.risks(data.risks)} · {t.cautions(data.cautions)}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground text-sm">{t.yourVerdict}</span>
          <ToggleGroup
            type="single"
            variant="outline"
            value={data.userVerdict ?? ""}
            aria-label={t.yourVerdict}
            onValueChange={(v) => a.onUserVerdict(v === "" ? null : (v as UserVerdict))}
          >
            {(["phishing", "spam", "legitimate"] as const).map((v) => (
              <ToggleGroupItem key={v} value={v} className="min-h-11">
                {t.verdict[v]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </div>
      <div className="grid gap-4 border-t pt-4">
        <CaseNotes key={data.note} note={data.note} onSave={a.onSaveNote} />
        <CaseLabels labels={data.labels} onChange={a.onLabels} />
      </div>
    </>
  );
}

function NavLink(props: {
  to: "/" | "/settings" | "/accounts";
  title: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <Link
      to={props.to}
      onClick={props.onClick}
      className="flex min-h-11 flex-col justify-center rounded-md px-3 py-1 hover:bg-accent"
    >
      <span>{props.title}</span>
      <span className="text-muted-foreground text-xs">{props.hint}</span>
    </Link>
  );
}
