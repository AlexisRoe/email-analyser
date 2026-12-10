import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import type { Check, DomainRow, IpRow, LinkRow, Reputation } from "./iocs-model";
import { TONE_SOFT, TONE_TEXT } from "./tone";

const t = strings.iocs;

type Focus = { focused: readonly number[] };

const rowClass = (focused: boolean) =>
  cn("align-top", focused && "outline-2 outline-ring -outline-offset-2");

/** Defanged indicator: monospace text, tinted by tone. Never a link. */
function Indicator({ value, tone }: { value: string; tone: Check["tone"] }) {
  return (
    <code
      className={cn(
        "wrap-anywhere rounded px-1 font-mono text-sm",
        tone !== "neutral" && TONE_SOFT[tone],
      )}
    >
      {value}
    </code>
  );
}

/** Short check labels plus the numbers of the findings that point here. */
export function Checks({
  checks,
  findings,
}: {
  checks: readonly Check[];
  findings: readonly number[];
}) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-1 font-medium text-sm">
      {checks.map((c, i) => (
        <span key={c.label} className={TONE_TEXT[c.tone]}>
          {i > 0 ? <span aria-hidden="true">· </span> : null}
          {c.label}
        </span>
      ))}
      {findings.length > 0 ? (
        <span className="text-muted-foreground">
          <span className="sr-only">{t.findingNumbers}: </span>
          {findings.map((n) => `#${n}`).join(" ")}
        </span>
      ) : null}
    </span>
  );
}

function Empty({ cols, flagged }: { cols: number; flagged: boolean }) {
  return (
    <TableRow>
      <TableCell colSpan={cols} className="py-6 text-center text-muted-foreground">
        {flagged ? t.nothingFlagged : t.nothing}
      </TableCell>
    </TableRow>
  );
}

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table aria-label={label}>{children}</Table>
    </div>
  );
}

function VtResult({ reputation: r }: { reputation: Reputation }) {
  if (r.state === "unchecked") return null;
  return (
    <span className={cn("block text-sm", r.state === "flagged" ? "text-risk" : "text-verified")}>
      {r.state === "flagged" ? t.vtResult(r.malicious, r.suspicious) : t.vtClean}
    </span>
  );
}

type LinksTableProps = Focus & {
  rows: readonly LinkRow[];
  flaggedOnly: boolean;
  checking: number | null;
  onCheck: (row: LinkRow) => void;
};

/** Reader sees / click goes to / check. Targets are defanged text, never clickable. */
export function LinksTable({ rows, focused, flaggedOnly, checking, onCheck }: LinksTableProps) {
  return (
    <Frame label={t.links}>
      <TableHeader>
        <TableRow>
          <TableHead>{t.readerSees}</TableHead>
          <TableHead>{t.goesTo}</TableHead>
          <TableHead>{t.check}</TableHead>
          <TableHead className="sr-only">{t.actions}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? <Empty cols={4} flagged={flaggedOnly} /> : null}
        {rows.map((l) => (
          <TableRow key={l.index} className={rowClass(focused.includes(l.index))}>
            <TableCell className="whitespace-normal">
              <span className="wrap-anywhere block">{l.text}</span>
              <span className="text-muted-foreground text-sm">{l.kind}</span>
            </TableCell>
            <TableCell className="whitespace-normal">
              <Indicator value={l.target} tone={l.tone} />
            </TableCell>
            <TableCell className="whitespace-normal">
              <Checks checks={l.checks} findings={l.findings} />
              <VtResult reputation={l.reputation} />
            </TableCell>
            <TableCell className="text-right">
              {l.checkable ? (
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={t.checkUrlOf(l.target)}
                  disabled={checking === l.index}
                  onClick={() => onCheck(l)}
                >
                  {checking === l.index ? t.checking : t.checkUrl}
                </Button>
              ) : null}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Frame>
  );
}

/** Disabled until the core has WHOIS/DNS; the wrapper keeps the tooltip reachable by keyboard. */
function WhoisButton({ domain }: { domain: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: focus target for the tooltip of a disabled button */}
        <span tabIndex={0} className="inline-flex rounded-md">
          <Button variant="outline" size="sm" disabled aria-label={t.whoisOf(domain)}>
            {t.whoisDns}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>{t.whoisSoon}</TooltipContent>
    </Tooltip>
  );
}

type DomainsTableProps = Focus & { rows: readonly DomainRow[]; flaggedOnly: boolean };

export function DomainsTable({ rows, focused, flaggedOnly }: DomainsTableProps) {
  return (
    <Frame label={t.domains}>
      <TableHeader>
        <TableRow>
          <TableHead>{t.domain}</TableHead>
          <TableHead>{t.appearsIn}</TableHead>
          <TableHead>{t.check}</TableHead>
          <TableHead className="sr-only">{t.actions}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? <Empty cols={4} flagged={flaggedOnly} /> : null}
        {rows.map((d) => (
          <TableRow key={d.index} className={rowClass(focused.includes(d.index))}>
            <TableCell className="whitespace-normal">
              <Indicator value={d.domain} tone={d.tone} />
            </TableCell>
            <TableCell className="whitespace-normal">{d.appearsIn}</TableCell>
            <TableCell className="whitespace-normal">
              <Checks checks={d.checks} findings={d.findings} />
            </TableCell>
            <TableCell className="text-right">
              <WhoisButton domain={d.domain} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Frame>
  );
}

type IpsTableProps = Focus & { rows: readonly IpRow[]; flaggedOnly: boolean };

export function IpsTable({ rows, focused, flaggedOnly }: IpsTableProps) {
  return (
    <Frame label={t.ips}>
      <TableHeader>
        <TableRow>
          <TableHead>{t.address}</TableHead>
          <TableHead>{t.appearsIn}</TableHead>
          <TableHead title={t.reverseDnsHint}>{t.reverseDns}</TableHead>
          <TableHead>{t.check}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? <Empty cols={4} flagged={flaggedOnly} /> : null}
        {rows.map((ip) => (
          <TableRow key={ip.index} className={rowClass(focused.includes(ip.index))}>
            <TableCell className="whitespace-normal">
              <Indicator value={ip.address} tone={ip.tone} />
              <span className="block text-muted-foreground text-sm">{ip.scope}</span>
            </TableCell>
            <TableCell className="whitespace-normal">{ip.appearsIn}</TableCell>
            <TableCell className="wrap-anywhere whitespace-normal font-mono text-sm">
              {ip.rdns ?? t.nowhere}
            </TableCell>
            <TableCell className="whitespace-normal">
              <Checks checks={ip.checks} findings={ip.findings} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Frame>
  );
}
