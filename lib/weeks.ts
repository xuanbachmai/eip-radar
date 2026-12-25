// Change log grouped into ISO weeks (Monday to Sunday, UTC).

import type { ChangeEvent } from "./types";

export function weekOf(iso: string | number | Date): string {
  const d = new Date(iso);
  const day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return new Date(day).toISOString().slice(0, 10);
}

export function weekEnd(week: string): string {
  return new Date(Date.parse(`${week}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
}

export function groupByWeek(events: ChangeEvent[]): Map<string, ChangeEvent[]> {
  const out = new Map<string, ChangeEvent[]>();
  for (const e of [...events].sort((a, b) => b.at.localeCompare(a.at))) out.set(weekOf(e.at), [...(out.get(weekOf(e.at)) ?? []), e]);
  return out;
}

/** Changes that decide something: a date, a fork decision, or a late or final status. */
export function isMajor(e: ChangeEvent): boolean {
  if (e.type === "activation_scheduled" || e.type === "blob_params_set") return true;
  if (e.type === "fork_inclusion_change") return e.to === "Scheduled" || e.from === "Scheduled" || (e.to === "Declined" && e.from !== null);
  if (e.type === "status_change") return ["Last Call", "Final", "Withdrawn"].includes(e.to);
  return false;
}

/** Plain factual headline for a week nobody has written up. */
export function autoHeadline(events: ChangeEvent[]): string {
  const eips = new Set(events.flatMap((e) => ("eip" in e ? [e.eip] : []))).size;
  const major = events.filter(isMajor).length;
  if (!events.length) return "Nothing changed this week";
  const what = eips ? `${eips} EIP${eips === 1 ? "" : "s"} changed` : `${events.length} upgrade change${events.length === 1 ? "" : "s"}`;
  return major ? `${what}, including ${major} decision${major === 1 ? "" : "s"}` : `${what}, no decisions`;
}
