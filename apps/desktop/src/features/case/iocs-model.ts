// Pure view model of the IOCs tab: links, domains, IP addresses, images, "What to look for".
// Every value comes from the email and is hostile: shown defanged as text, never as a link,
// never fetched. Checks are local heuristics plus the engine's findings; no lookups here.
import type { AuthResults, IocKind, Iocs, ReputationEntry } from "@/ipc/bindings";
import { defang } from "@/lib/defang";
import { strings } from "@/lib/strings";
import type { BodyFinding } from "./body-model";
import type { HeaderField, LookForItem, Tone } from "./headers-model";

const t = strings.iocs;

export type IocView = "links" | "domains" | "ips" | "images";
export const IOC_VIEWS: readonly IocView[] = ["links", "domains", "ips", "images"];

export const VIEW_KIND: Record<IocView, IocKind> = {
  links: "link",
  domains: "domain",
  ips: "ip",
  images: "image",
};

export type Check = { label: string; tone: Tone };

export type Reputation =
  | { state: "unchecked" }
  | { state: "clean" }
  | { state: "flagged"; malicious: number; suspicious: number };

type Row = {
  /** Index into the matching `document.ioc` list. */
  index: number;
  tone: Tone;
  checks: Check[];
  /** Numbers of the findings that point at this indicator. */
  findings: number[];
};

export type LinkRow = Row & {
  /** What the reader sees, defanged; placeholder when the link has no text. */
  text: string;
  kind: string;
  target: string;
  /** Only http(s) targets can be looked up. */
  checkable: boolean;
  reputation: Reputation;
};
export type DomainRow = Row & { domain: string; appearsIn: string };
export type IpRow = Row & {
  address: string;
  scope: string;
  appearsIn: string;
  rdns: string | null;
};
export type ImageRow = Row & {
  name: string;
  meta: string;
  source: string;
  remote: boolean;
};

export type IocContext = {
  iocs: Iocs;
  headers: readonly HeaderField[];
  auth: AuthResults | null;
  findings: readonly BodyFinding[];
  reputation: readonly ReputationEntry[];
};

export type IocModel = {
  links: LinkRow[];
  domains: DomainRow[];
  ips: IpRow[];
  images: ImageRow[];
};

const TONE_RANK: Record<Tone, number> = { risk: 4, caution: 3, info: 2, verified: 1, neutral: 0 };

/** Highest tone wins; a risk finding beats a "verified" heuristic. */
export function worst(tones: readonly Tone[]): Tone {
  return tones.reduce<Tone>((a, b) => (TONE_RANK[b] > TONE_RANK[a] ? b : a), "neutral");
}

export const isFlagged = (r: { tone: Tone }) => r.tone === "risk" || r.tone === "caution";

/** Labels for engine findings the tab can name in a few words; others show only their number. */
const CODE_LABELS: Record<string, Check> = {
  "link.text_mismatch": { label: t.textMismatch, tone: "risk" },
  "link.redirector": { label: t.redirect, tone: "caution" },
  "body.tracking_pixel": { label: t.trackingPixel, tone: "caution" },
  "sender.lookalike_domain": { label: t.lookalike, tone: "risk" },
};

function row(index: number, kind: IocKind, checks: Check[], findings: readonly BodyFinding[]) {
  const linked = findings.filter((f) => f.iocs.some((a) => a.ioc === kind && a.index === index));
  const fromCodes = linked.flatMap((f) => {
    const c = CODE_LABELS[f.code];
    return c ? [{ ...c, tone: f.severity }] : [];
  });
  const all = [...checks, ...fromCodes].filter(
    (c, i, a) => a.findIndex((d) => d.label === c.label) === i,
  );
  return {
    index,
    checks: all,
    tone: worst([...all.map((c) => c.tone), ...linked.map((f) => f.severity)]),
    findings: linked.map((f) => f.n),
  };
}

// --- hosts and domains ---------------------------------------------------------------------

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export function isIp(host: string): boolean {
  return IPV4.test(host) || host.includes(":");
}

/** Lower-case host of an absolute URL, brackets stripped; null for anything else. */
export function hostOf(value: string): string | null {
  const m = /^[a-z][a-z0-9+.-]*:\/\/(?:[^@/?#]*@)?(\[[^\]]*\]|[^/:?#]+)/i.exec(value.trim());
  const host = m?.[1]?.toLowerCase().replace(/^\[|\]$/g, "");
  return host ? host.replace(/\.$/, "") : null;
}

/** Host a link text claims to go to (`https://a.b/x` or `a.b/x`); null when it is plain words. */
export function claimedHost(text: string): string | null {
  const s = text.trim();
  if (/\s/.test(s)) return null;
  const host = hostOf(s) ?? /^(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)(?:[/?#:]|$)/i.exec(s)?.[0];
  if (!host) return null;
  return host
    .replace(/[/?#:].*$/, "")
    .toLowerCase()
    .replace(/^www\./, "");
}

/** Last two labels: a coarse registered domain for comparisons when the engine gives none. */
export function siteOf(host: string): string {
  if (isIp(host)) return host;
  return host.split(".").slice(-2).join(".");
}

const sameSite = (a: string, b: string) => siteOf(a) === siteOf(b);

/** `c0ntoso` → `contoso`: digits and glyph pairs that pass for letters. */
function normalise(label: string): string {
  return label
    .toLowerCase()
    .replaceAll("rn", "m")
    .replaceAll("vv", "w")
    .replace(
      /[0134578]/g,
      (d) => ({ 0: "o", 1: "l", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b" })[d] ?? d,
    );
}

/** True when `domain` imitates `target`: same after normalising, or `target` with extras. */
export function isLookalike(domain: string, target: string): boolean {
  const a = siteOf(domain).split(".")[0] ?? "";
  const b = siteOf(target).split(".")[0] ?? "";
  if (a === "" || b === "" || siteOf(domain) === siteOf(target)) return false;
  const na = normalise(a);
  const nb = normalise(b);
  return na === nb || (nb.length >= 4 && na.includes(nb));
}

function emailAddress(value: string | undefined): string | null {
  const a = value
    ? [...value.matchAll(/([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+)/g)].at(-1)?.[0]
    : undefined;
  return a ? a.toLowerCase().replace(/\.$/, "") : null;
}

function emailDomain(value: string | undefined): string | null {
  return emailAddress(value)?.split("@")[1] ?? null;
}

const headerValue = (headers: readonly HeaderField[], name: string) =>
  headers.find((h) => h.name.toLowerCase() === name)?.value;

function mentions(value: string, needle: string): boolean {
  const v = value.toLowerCase();
  const n = needle.toLowerCase();
  let at = v.indexOf(n);
  while (at >= 0) {
    const before = v[at - 1] ?? " ";
    const after = v[at + n.length] ?? " ";
    if (!/[a-z0-9-]/.test(before) && !/[a-z0-9-]/.test(after)) return true;
    // Subdomain match: `mail.example.test` mentions `example.test`.
    if (before === "." && !/[a-z0-9-]/.test(after)) return true;
    at = v.indexOf(n, at + 1);
  }
  return false;
}

/** Names of the headers that mention `needle`, in order, without repeats. */
function headersMentioning(headers: readonly HeaderField[], needle: string): string[] {
  return [...new Set(headers.filter((h) => mentions(h.value, needle)).map((h) => h.name))];
}

const authFails = (auth: AuthResults | null) =>
  auth !== null && [auth.spf, auth.dmarc].some((r) => r === "fail" || r === "softfail");
const authPasses = (auth: AuthResults | null) => auth !== null && auth.dmarc === "pass";

/** "Appears in": at most this many places, then "+n". */
const MAX_PLACES = 4;
function places(list: readonly string[]): string {
  if (list.length === 0) return t.nowhere;
  const extra = list.length - MAX_PLACES;
  const shown = list.slice(0, MAX_PLACES).join(" · ");
  return extra > 0 ? `${shown} · ${t.more(extra)}` : shown;
}

// --- links ---------------------------------------------------------------------------------

const RECIPIENT_PARAMS = /[?&](u|uid|user|userid|email|e|rid|recipient|subscriber)=/i;

function linkChecks(
  href: string,
  text: string,
  kind: string,
  recipient: string | null,
  brands: readonly string[],
): Check[] {
  const out: Check[] = [];
  const host = hostOf(href) ?? (/^mailto:/i.test(href) ? emailDomain(href) : null);
  if (/^mailto:/i.test(href)) out.push({ label: t.emailAddress, tone: "neutral" });
  const shown = claimedHost(text);
  if (host && shown && !sameSite(host, shown)) out.push({ label: t.textMismatch, tone: "risk" });
  if (host && isIp(host)) out.push({ label: t.bareIp, tone: "risk" });
  if (host && brands.some((b) => isLookalike(host, b))) {
    out.push({ label: t.lookalike, tone: "risk" });
  }
  if (kind === "form") out.push({ label: t.formTarget, tone: "caution" });
  const local = recipient?.split("@")[0];
  if (RECIPIENT_PARAMS.test(href) || (local && href.toLowerCase().includes(`=${local}`))) {
    out.push({ label: t.recipientId, tone: "caution" });
  }
  return out;
}

/** Query string and fragment stripped, as the core does before a URL lookup. */
export const lookupUrl = (href: string) => href.split(/[?#]/)[0] ?? href;

function reputationOf(
  indicator: string,
  kind: ReputationEntry["kind"],
  entries: readonly ReputationEntry[],
): Reputation {
  const e = entries.find((r) => r.kind === kind && r.indicator === indicator);
  if (e === undefined) return { state: "unchecked" };
  if (e.malicious + e.suspicious === 0) return { state: "clean" };
  return { state: "flagged", malicious: e.malicious, suspicious: e.suspicious };
}

const LINK_KIND: Record<string, string> = {
  anchor: t.kindLink,
  form: t.kindForm,
  image: t.kindImage,
  other: t.kindOther,
};

function links(ctx: IocContext, recipient: string | null, brands: readonly string[]): LinkRow[] {
  return ctx.iocs.links.map((l, index) => {
    const text = l.text.trim();
    const checkable = /^https?:\/\//i.test(l.href);
    const rep = checkable
      ? reputationOf(lookupUrl(l.href), "url", ctx.reputation)
      : ({ state: "unchecked" } as const);
    const r = row(index, "link", linkChecks(l.href, text, l.kind, recipient, brands), ctx.findings);
    if (rep.state === "flagged") r.checks.push({ label: t.vtFlagged, tone: "risk" });
    return {
      ...r,
      tone: rep.state === "flagged" ? "risk" : r.tone,
      text: text === "" ? t.noText : defang(text),
      kind: LINK_KIND[l.kind] ?? t.kindOther,
      target: defang(l.href),
      checkable,
      reputation: rep,
    };
  });
}

// --- domains -------------------------------------------------------------------------------

const ROUTING = new Set(["received", "return-path", "x-originating-ip", "dkim-signature"]);

function domains(ctx: IocContext, sender: string | null, recipient: string | null): DomainRow[] {
  const linkHosts = ctx.iocs.links.map((l) => hostOf(l.href));
  const imageHosts = ctx.iocs.images.map((i) => hostOf(i.src));
  return ctx.iocs.domains.map((d, index) => {
    const name = d.domain.toLowerCase();
    const site = d.registered_domain.toLowerCase() || siteOf(name);
    const inHeaders = headersMentioning(ctx.headers, name);
    const ends = (h: string | null) => h !== null && (h === name || h.endsWith(`.${name}`));
    const where = [
      ...inHeaders,
      ...(linkHosts.some(ends) ? [t.inLinks] : []),
      ...(imageHosts.some(ends) ? [t.inImages] : []),
    ];
    const checks: Check[] = [];
    if (recipient && siteOf(recipient) === site) {
      checks.push({ label: t.yourOrg, tone: "verified" });
    } else if (sender && siteOf(sender) === site) {
      checks.push(
        authFails(ctx.auth)
          ? { label: t.senderAuthFails, tone: "risk" }
          : { label: t.sender, tone: authPasses(ctx.auth) ? "verified" : "neutral" },
      );
    } else if (inHeaders.length > 0 && inHeaders.every((h) => ROUTING.has(h.toLowerCase()))) {
      checks.push({ label: t.sendingService, tone: "neutral" });
    } else {
      checks.push({ label: t.unrelated, tone: "caution" });
    }
    const targets = [sender, recipient].filter((x): x is string => x !== null);
    if (targets.some((x) => isLookalike(site, x)))
      checks.push({ label: t.lookalike, tone: "risk" });
    if (d.punycode) checks.push({ label: t.punycode, tone: "risk" });
    const r = row(index, "domain", checks, ctx.findings);
    return { ...r, domain: defang(d.domain), appearsIn: places(where) };
  });
}

// --- IP addresses --------------------------------------------------------------------------

/** RFC 1918, loopback, link-local, CGNAT and IPv6 ULA / link-local / loopback. */
export function isPrivateIp(ip: string): boolean {
  const m = IPV4.exec(ip);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    return (
      a === 10 ||
      a === 127 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  const v = ip.toLowerCase();
  return v === "::1" || /^f[cd][0-9a-f]{0,2}:/.test(v) || /^fe[89ab][0-9a-f]?:/.test(v);
}

/** `(name [addr])` pairs in Received headers; static pattern, bounded input. */
const NAME_ADDR = /\(\s*([A-Za-z0-9.-]{1,253})\s+\[(?:IPv6:)?([0-9A-Fa-f.:]{1,45})\]/g;

/** Name the receiving server recorded for `ip` (`from x (name [ip])`); null when unknown. */
function reportedName(received: readonly string[], ip: string): string | null {
  for (const v of received) {
    for (const m of v.matchAll(NAME_ADDR)) {
      const name = m[1]?.toLowerCase();
      if (m[2]?.toLowerCase() === ip && name && name !== "unknown") return name;
    }
  }
  return null;
}

type Spf = "listed" | "not-listed" | "unknown";

function spfFor(headers: readonly HeaderField[], ip: string): Spf {
  const v = headers.find(
    (h) => h.name.toLowerCase() === "received-spf" && mentions(h.value, ip),
  )?.value;
  if (v === undefined) return "unknown";
  const result = v
    .trim()
    .split(/[\s(;]/)[0]
    ?.toLowerCase();
  if (result === "pass") return "listed";
  return result === "fail" || result === "softfail" ? "not-listed" : "unknown";
}

function ips(ctx: IocContext): IpRow[] {
  const received = ctx.headers.filter((h) => h.name.toLowerCase() === "received");
  const linkHosts = ctx.iocs.links.map((l) => hostOf(l.href));
  return ctx.iocs.ips.map((ip, index) => {
    const value = ip.value.toLowerCase();
    const priv = isPrivateIp(value);
    // Received headers are newest first; hops count in travel order, as on the Route view.
    const hops = received.flatMap((h, i) =>
      mentions(h.value, value) ? [t.hop(received.length - i)] : [],
    );
    const other = headersMentioning(ctx.headers, value).filter(
      (n) => n.toLowerCase() !== "received",
    );
    const asLink = linkHosts.includes(value);
    const rdns = reportedName(
      received.map((h) => h.value),
      value,
    );
    const spf = spfFor(ctx.headers, value);
    const checks: Check[] = [];
    if (priv) checks.push({ label: t.privateNet, tone: "verified" });
    if (!priv && hops.length > 0 && rdns === null) checks.push({ label: t.noDns, tone: "caution" });
    if (spf === "not-listed") checks.push({ label: t.notInSpf, tone: "risk" });
    if (spf === "listed") checks.push({ label: t.inSpf, tone: "verified" });
    if (asLink) checks.push({ label: t.linkHost, tone: "risk" });
    if (checks.length === 0) checks.push({ label: t.publicIp, tone: "neutral" });
    const r = row(index, "ip", checks, ctx.findings);
    const where = [...hops, ...other, ...(asLink ? [t.linkTarget] : [])];
    return {
      ...r,
      address: defang(ip.value),
      scope: `${priv ? t.private : t.public}${ip.type === "ipv6" ? " · IPv6" : ""}`,
      appearsIn: where.length === 0 && ip.source === "body" ? t.inBody : places(where),
      rdns,
    };
  });
}

// --- images --------------------------------------------------------------------------------

const MAX_SRC = 80;

function imageName(src: string, type: string, cid: string | null | undefined): string {
  if (type === "cid") return `cid:${cid ?? src.replace(/^cid:/i, "")}`;
  if (type === "data") return /^data:([^;,]*)/i.exec(src)?.[1] || t.inlineData;
  const path = src.split(/[?#]/)[0] ?? "";
  const last = path.split("/").at(-1) ?? "";
  return last === "" ? (hostOf(src) ?? t.unnamedImage) : last;
}

function images(ctx: IocContext): ImageRow[] {
  return ctx.iocs.images.map((img, index) => {
    const remote = img.type === "remote";
    const kind = remote ? t.remoteNotLoaded : img.type === "cid" ? t.embedded : t.inlineData;
    const meta = [kind, img.file_type?.toUpperCase()].filter(Boolean).join(" · ");
    const checks: Check[] = remote
      ? [{ label: t.remoteImage, tone: "caution" }]
      : [{ label: t.noRequest, tone: "verified" }];
    const src = img.src.length > MAX_SRC ? `${img.src.slice(0, MAX_SRC)}…` : img.src;
    const r = row(index, "image", checks, ctx.findings);
    return {
      ...r,
      name: defang(imageName(img.src, img.type, img.content_id)),
      meta,
      source: defang(src),
      remote,
    };
  });
}

// --- model ---------------------------------------------------------------------------------

export function iocModel(ctx: IocContext): IocModel {
  const sender = emailDomain(headerValue(ctx.headers, "from"));
  const recipient = emailDomain(headerValue(ctx.headers, "to"));
  const brands = [sender, recipient].filter((x): x is string => x !== null);
  return {
    links: links(ctx, emailAddress(headerValue(ctx.headers, "to")), brands),
    domains: domains(ctx, sender, recipient),
    ips: ips(ctx),
    images: images(ctx),
  };
}

/** Number of indicators: the IOCs tab badge and the sum of the four sub-tab counts. */
export function iocCount(iocs: Iocs): number {
  return iocs.links.length + iocs.domains.length + iocs.ips.length + iocs.images.length;
}

/** Findings that point at one kind of indicator. */
export function findingsFor(view: IocView, findings: readonly BodyFinding[]): BodyFinding[] {
  return findings.filter((f) => f.iocs.some((a) => a.ioc === VIEW_KIND[view]));
}

const item = (id: string, tone: Tone, expect: string, result: string): LookForItem => ({
  id,
  tone,
  expect,
  result,
});

const has = (r: { checks: Check[] }, label: string) => r.checks.some((c) => c.label === label);

/** What a clean message would show in this view, and what this one shows. */
export function iocLookFor(view: IocView, m: IocModel, ctx: IocContext): LookForItem[] {
  if (view === "links") {
    const mismatch = m.links.filter((l) => has(l, t.textMismatch)).length;
    const sender = emailDomain(headerValue(ctx.headers, "from"));
    const hosts = new Set(
      ctx.iocs.links.flatMap((l) => {
        const h = hostOf(l.href);
        return h && (sender === null || !sameSite(h, sender)) ? [siteOf(h)] : [];
      }),
    );
    const bare = m.links.filter((l) => has(l, t.bareIp)).length;
    return [
      mismatch > 0
        ? item("text", "risk", t.lookForText, t.mismatches(mismatch))
        : item("text", "verified", t.lookForText, t.allMatch),
      hosts.size > 0
        ? item("hosts", "risk", t.lookForHosts, t.otherHosts(hosts.size))
        : item("hosts", "verified", t.lookForHosts, t.yes),
      bare > 0
        ? item("bare", "risk", t.lookForBareIp, t.found(bare))
        : item("bare", "verified", t.lookForBareIp, t.none),
    ];
  }
  if (view === "domains") {
    const unrelated = m.domains.filter(
      (d) => !has(d, t.yourOrg) && !has(d, t.sender) && !has(d, t.senderAuthFails),
    ).length;
    const look = m.domains.filter((d) => has(d, t.lookalike)).length;
    return [
      unrelated > 0
        ? item("owner", "risk", t.lookForOwner, t.unrelatedCount(unrelated))
        : item("owner", "verified", t.lookForOwner, t.yes),
      look > 0
        ? item("lookalike", "caution", t.lookForLookalike, t.lookalikes(look))
        : item("lookalike", "verified", t.lookForLookalike, t.none),
      item("age", "neutral", t.lookForAge, t.runWhois),
    ];
  }
  if (view === "ips") {
    // The topmost Received header names the server that handed the message to your side.
    const top = ctx.headers.find((h) => h.name.toLowerCase() === "received")?.value ?? "";
    const raw = ctx.iocs.ips.find((i) => !isPrivateIp(i.value) && mentions(top, i.value))?.value;
    const sending = m.ips.find((i) => ctx.iocs.ips[i.index]?.value === raw);
    const spf = raw === undefined ? "unknown" : spfFor(ctx.headers, raw);
    return [
      sending === undefined
        ? item("dns", "neutral", t.lookForDns, t.unknown)
        : sending.rdns
          ? item("dns", "verified", t.lookForDns, sending.rdns)
          : item("dns", "caution", t.lookForDns, t.none),
      spf === "not-listed"
        ? item("spf", "risk", t.lookForSpf, t.notListed)
        : spf === "listed"
          ? item("spf", "verified", t.lookForSpf, t.listed)
          : item("spf", "neutral", t.lookForSpf, t.unknown),
    ];
  }
  const remote = m.images.filter((i) => i.remote).length;
  const pixels = m.images.filter((i) => has(i, t.trackingPixel)).length;
  return [
    remote > 0
      ? item("remote", "caution", t.lookForRemote, t.remoteCount(remote))
      : item("remote", "verified", t.lookForRemote, t.none),
    pixels > 0
      ? item("pixel", "caution", t.lookForPixel, t.found(pixels))
      : item("pixel", "verified", t.lookForPixel, t.none),
    item("logo", "neutral", t.lookForLogo, t.compareByEye),
  ];
}
