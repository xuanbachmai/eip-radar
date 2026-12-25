// Joins the change log with written briefs, for the homepage and /week/[date].

import "server-only";
import { getBriefs } from "./briefs";
import { getSiteData } from "./data";
import { eipMap } from "./derive";
import { autoHeadline, groupByWeek, weekOf } from "./weeks";

/** A brief stays on the homepage this long after its week began, unless a newer one exists. */
const LEAD_DAYS = 14;

export async function getWeeks(now = Date.now()) {
  const [{ snapshot, changes }, briefs] = await Promise.all([getSiteData(), getBriefs()]);
  const byWeek = groupByWeek(changes);
  const written = new Map(briefs.map((b) => [b.week, b]));
  const weeks = [...new Set([...byWeek.keys(), ...written.keys()])].sort((a, b) => b.localeCompare(a));
  const list = weeks.map((week) => {
    const events = byWeek.get(week) ?? [];
    const brief = written.get(week);
    return { week, events, brief, title: brief?.title ?? autoHeadline(events) };
  });
  const recent = list.find((w) => w.brief && now - Date.parse(`${w.week}T00:00:00Z`) < LEAD_DAYS * 86_400_000);
  return {
    snapshot,
    list,
    /** Newest recent write-up, else the newest week with changes, so a quiet Monday isn't an empty page. */
    lead: recent ?? list[0],
    thisWeek: weekOf(now),
    eips: eipMap(snapshot),
    upgradeNames: Object.fromEntries(snapshot.upgrades.map((u) => [u.slug, u.name])),
  };
}
