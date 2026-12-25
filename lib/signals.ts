// Things that change Ethereum or the EVM without a core EIP: client and compiler releases, security
// warnings, Ethereum Foundation posts, core developer calls and the block gas limit.
// Parsing is pure; lib/signals-fetch.ts does the I/O.

import { BLOG_CATEGORIES, DEADLINES, SIGNALS_SINCE, type Deadline, type WatchedClient } from "../config/watch";

export type SignalKind = "security" | "client" | "compiler" | "announcement";
export type Severity = "low" | "medium" | "high" | "critical";

export interface Signal {
  id: string;
  /** ISO time it was published. */
  at: string;
  kind: SignalKind;
  /** Who published it, e.g. "Geth" or "Ethereum Foundation". */
  source: string;
  title: string;
  url: string;
  severity?: Severity;
  /** The release notes call the update mandatory. */
  mandatory?: boolean;
}

export interface ClientState {
  name: string;
  layer: WatchedClient["layer"];
  version: string;
  at: string;
  url: string;
  /** Deadline id → first stable release whose notes confirm it. */
  confirmed: Record<string, { version: string; url: string }>;
}

export interface CompilerBug {
  id: string;
  name: string;
  summary: string;
  severity: string;
  introduced?: string;
  fixed?: string;
}

export interface CoreCall {
  title: string;
  date: string; // YYYY-MM-DD
  url: string;
}

export interface Signals {
  signals: Signal[];
  clients: ClientState[];
  solidityBugs: CompilerBug[];
  calls: CoreCall[];
  /** Millions of gas per block, or null until the first successful read. */
  gasLimitM: number | null;
}

export const EMPTY_SIGNALS: Signals = { signals: [], clients: [], solidityBugs: [], calls: [], gasLimitM: null };

export interface GitHubRelease {
  tag_name: string;
  name: string | null;
  body: string | null;
  html_url: string;
  published_at: string;
  prerelease: boolean;
  draft: boolean;
}

const recent = (iso: string) => iso >= SIGNALS_SINCE;

/** Some projects publish release candidates or test bundles without GitHub's pre-release flag. */
const PRE_TAG = /(?:rc|alpha|beta|nightly|preview|dev|test)/i;
export const isStable = (r: GitHubRelease) => !r.prerelease && !r.draft && !PRE_TAG.test(r.tag_name);

export function isMandatory(body: string): boolean {
  return /\bmandatory\b/i.test(body.replace(/\b(?:not|non-?)\s*(?:a\s+)?mandatory\b/gi, ""));
}

export function clientState(c: WatchedClient, releases: GitHubRelease[], deadlines: readonly Deadline[] = DEADLINES): ClientState | undefined {
  const stable = releases.filter(isStable).sort((a, b) => a.published_at.localeCompare(b.published_at));
  const latest = stable[stable.length - 1];
  if (!latest) return undefined;
  const confirmed: ClientState["confirmed"] = {};
  for (const d of deadlines) {
    if (!d.layers.includes(c.layer)) continue;
    const hit = stable.find((r) => d.evidence.test(r.body ?? ""));
    if (hit) confirmed[d.id] = { version: hit.tag_name, url: hit.html_url };
  }
  return { name: c.name, layer: c.layer, version: latest.tag_name, at: latest.published_at, url: latest.html_url, confirmed };
}

export function releaseSignals(source: string, repo: string, kind: "client" | "compiler", releases: GitHubRelease[]): Signal[] {
  return releases
    .filter((r) => isStable(r) && recent(r.published_at))
    .map((r) => ({
      id: `${repo}@${r.tag_name}`,
      at: r.published_at,
      kind,
      source,
      title: `${source} ${r.tag_name.replace(/^v(?=\d)/, "")}`,
      url: r.html_url,
      ...(isMandatory(r.body ?? "") ? { mandatory: true } : {}),
    }));
}

export function advisorySignals(source: string, list: { ghsa_id: string; summary: string; severity: string | null; html_url: string; published_at: string }[]): Signal[] {
  return list
    // QBFT, IBFT and Clique run private networks, not Ethereum.
    .filter((a) => recent(a.published_at) && !/\b(?:QBFT|IBFT2?|Clique)\b/i.test(a.summary))
    .map((a) => ({
      id: a.ghsa_id,
      at: a.published_at,
      kind: "security" as const,
      source,
      title: a.summary.replace(/`/g, ""),
      url: a.html_url,
      ...(a.severity && ["low", "medium", "high", "critical"].includes(a.severity) ? { severity: a.severity as Severity } : {}),
    }));
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();

export function parseBlogFeed(xml: string): Signal[] {
  const out: Signal[] = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const tag = (t: string) => decode(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(item!)?.[1] ?? "");
    const categories = [...item!.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/g)].flatMap((m) => decode(m[1]!).split(",").map((c) => c.trim()));
    if (!categories.some((c) => (BLOG_CATEGORIES as readonly string[]).includes(c))) continue;
    const [title, url, date] = [tag("title"), tag("link"), new Date(tag("pubDate"))];
    if (!title || !url.startsWith("https://blog.ethereum.org/") || Number.isNaN(date.getTime()) || !recent(date.toISOString())) continue;
    out.push({ id: url, at: date.toISOString(), kind: categories.includes("Security") ? "security" : "announcement", source: "Ethereum Foundation", title, url });
  }
  return out;
}

/** Solidity's own list of known bugs, this year's and last, newest first. The list carries no dates. */
export function parseSolidityBugs(list: { uid: string; name: string; summary: string; severity: string; introduced?: string; fixed?: string }[], year: number): CompilerBug[] {
  return list
    .filter((b) => Number(/SOL-(\d{4})/.exec(b.uid)?.[1]) >= year - 1)
    .map((b) => ({
      id: b.uid,
      name: b.name,
      summary: b.summary.replace(/``?/g, ""),
      severity: b.severity,
      ...(b.introduced ? { introduced: b.introduced } : {}),
      ...(b.fixed ? { fixed: b.fixed } : {}),
    }));
}

/** "All Core Devs - Execution (ACDE) #252, December 29, 2026" → title and date. */
export function parseCalls(issues: { title: string; html_url: string; pull_request?: unknown }[]): CoreCall[] {
  return issues
    .flatMap((i) => {
      const m = /^(All Core Devs.*?)(?:,|\s+-)\s+((?:[A-Z][a-z]+)\.? \d{1,2},? \d{4})\s*$/.exec(i.title);
      const t = m ? Date.parse(`${m[2]} UTC`) : NaN;
      return m && !i.pull_request && Number.isFinite(t) ? [{ title: m[1]!.trim(), date: new Date(t).toISOString().slice(0, 10), url: i.html_url }] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** New items win over stored ones with the same id; items that vanish upstream are kept as history. */
export function mergeSignals(old: Signal[], fresh: Signal[]): Signal[] {
  const by = new Map([...old, ...fresh].map((s) => [s.id, s]));
  return [...by.values()].sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
}

/** Worth a line in a weekly list: skips routine client releases and low-severity advisories. */
export function isNotable(s: Signal): boolean {
  if (s.kind === "client") return !!s.mandatory;
  if (s.kind === "security") return s.severity !== "low";
  return true;
}
