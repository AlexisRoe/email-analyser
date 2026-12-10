import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ScoreRing } from "@/components/ScoreRing";
import { Button } from "@/components/ui/button";
import type { CaseMenuData } from "@/lib/case-menu";
import { formatSize } from "@/lib/format";
import { strings } from "@/lib/strings";

const t = strings.caseMenu;

export type CaseMenuActions = {
  onExport: () => void;
  onCopyIocs: () => void;
  onDownload: () => void;
  onRunAgain: () => void;
  onOpenAnother: () => void;
  onDelete: () => void;
  onClose: () => void;
};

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
      <CaseSummary data={data} />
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

/**
 * Header facts and the estimated risk as its own part of the panel: on wide screens a full-height
 * column with a divider on its left (centred, ring above the text); on narrow ones a full-width
 * strip below the facts with a divider on top (ring beside the text). Negative margins cancel the
 * panel's `p-6` so the dividers reach its edges.
 */
function CaseSummary({ data }: { data: CaseMenuData }) {
  return (
    <div className="grid flex-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_auto]">
      {/* Subject gets twice the row spacing below it. */}
      <div className="flex min-w-0 flex-col gap-6">
        <div>
          <h2 className="text-muted-foreground text-sm">{t.subject}</h2>
          <p className="break-words font-semibold text-xl">{data.subject || t.noSubject}</p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
          <Row label={t.from} mono>
            {data.from}
          </Row>
          <Row label={t.to} mono>
            {data.to}
          </Row>
          <Row label={t.date}>{data.date}</Row>
          <Row label={t.messageId} mono>
            {data.messageId || t.missing}
          </Row>
          <Row label={t.fileName} mono>
            {data.file}
          </Row>
          <Row label={t.fileSize}>{data.size === null ? t.missing : formatSize(data.size)}</Row>
        </dl>
      </div>
      <section
        aria-labelledby="risk-title"
        className="-mx-6 -mb-6 flex flex-col gap-3 self-stretch border-t px-6 py-6 xl:-my-6 xl:mx-0 xl:justify-center xl:border-t-0 xl:border-s xl:ps-8 xl:pe-2 xl:text-center"
      >
        <h2 id="risk-title" className="text-muted-foreground text-sm">
          {t.risk}
        </h2>
        <div className="flex items-center gap-3 xl:flex-col xl:gap-5">
          <ScoreRing
            score={data.score}
            verdict={data.verdict}
            label={t.score(data.score)}
            className="xl:size-24"
          />
          <div>
            <p className="font-semibold">{strings.verdictText[data.verdict]}</p>
            <p className="text-muted-foreground text-sm">
              {t.risks(data.risks)} · {t.cautions(data.cautions)}
            </p>
          </div>
        </div>
      </section>
    </div>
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
