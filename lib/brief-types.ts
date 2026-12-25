// Weekly brief: what changed and who it affects. Client-safe; loading lives in lib/briefs.ts.

export const AUDIENCES = ["holders", "developers", "stakers", "nodes", "rollups"] as const;
export type Audience = (typeof AUDIENCES)[number];

export const AUDIENCE_LABEL: Record<Audience, string> = {
  holders: "ETH holders",
  developers: "App developers",
  stakers: "Stakers",
  nodes: "Node operators",
  rollups: "Rollup teams",
};

export interface ImpactRow {
  change: string;
  action: string;
}

export interface BriefItem {
  /** An item is about one EIP, one whole upgrade (slug), or a topic outside both. Exactly one is set. */
  eip?: number;
  upgrade?: string;
  /** Short name and kind, e.g. { name: "BN254", kind: "Cryptography" }. */
  topic?: { name: string; kind: string };
  headline: string;
  what: string;
  why: string;
  certainty: string;
  size: "low" | "medium" | "high";
  sizeReason: string;
  /** ISO time of a hard date readers must act before. */
  deadline?: string;
  /** Only audiences the change touches. Everyone else is reported as unaffected. */
  impact: Partial<Record<Audience, ImpactRow>>;
  sources: { label: string; url: string }[];
}

export interface Brief {
  /** Monday of the week, YYYY-MM-DD (UTC). */
  week: string;
  /** Only `approved` briefs appear on the public site. */
  status: "draft" | "approved";
  title: string;
  summary: string;
  items: BriefItem[];
}

/** Problems that would make a brief unsafe to show. Empty means valid. */
export function checkBrief(b: Brief): string[] {
  const out: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.week) || new Date(`${b.week}T00:00:00Z`).getUTCDay() !== 1) out.push("week must be a Monday");
  if (b.status !== "draft" && b.status !== "approved") out.push("status must be draft or approved");
  if (!b.title || !b.summary) out.push("title and summary are required");
  if (!b.items?.length) out.push("needs at least one item");
  for (const i of b.items ?? []) {
    const at = i.topic?.name ?? i.upgrade ?? `EIP-${i.eip}`;
    if ([Number.isInteger(i.eip), !!i.upgrade, !!(i.topic?.name && i.topic.kind)].filter(Boolean).length !== 1) out.push(`${at}: needs exactly one of eip, upgrade or topic`);
    for (const k of ["headline", "what", "why", "certainty", "sizeReason"] as const) if (!i[k]) out.push(`${at}: ${k} is empty`);
    if (!["low", "medium", "high"].includes(i.size)) out.push(`${at}: size`);
    for (const [a, r] of Object.entries(i.impact)) {
      if (!(AUDIENCES as readonly string[]).includes(a)) out.push(`${at}: unknown audience ${a}`);
      if (!r?.change || !r?.action) out.push(`${at}: ${a} needs change and action`);
    }
    if (!i.sources?.length || i.sources.some((s) => !s.url.startsWith("https://"))) out.push(`${at}: needs https sources`);
    if (i.deadline && Number.isNaN(Date.parse(i.deadline))) out.push(`${at}: deadline`);
  }
  return out;
}
