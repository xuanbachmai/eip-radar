import Link from "next/link";
import { EarlierWeeks, WeekView } from "@/components/brief/week-view";
import { UpgradeRoute } from "@/components/brief/upgrade-route";
import { ChipGrid } from "@/components/dashboard/chip-grid";
import { InclusionBoard } from "@/components/dashboard/inclusion-board";
import { LastCallWatch } from "@/components/dashboard/last-call-watch";
import { SinceLastVisit } from "@/components/dashboard/since-last-visit";
import { WatchlistPanel } from "@/components/dashboard/watchlist-panel";
import { Section } from "@/components/ui/stat";
import { STATUS_ORDER, upgradeMembers, upgradeStatus } from "@/lib/derive";
import { DEADLINES } from "@/config/watch";
import { fmtDate } from "@/lib/format";
import { getSignals, notableInWeek, openWarnings } from "@/lib/signals-data";
import { nextUpgrade, summarise } from "@/lib/summary";
import { TRACKS } from "@/lib/types";
import { getWeeks } from "@/lib/week-data";

export const revalidate = 21600;

export default async function Home() {
  const now = Date.now();
  const { snapshot: s, list, lead, thisWeek, eips, upgradeNames } = await getWeeks(now);
  const sum = summarise(s, now);
  const warnings = await openWarnings(now);
  const { clients } = await getSignals();
  const deadline = DEADLINES.find((d) => d.timestamp * 1000 > now);
  const due = deadline ? clients.filter((c) => deadline.layers.includes(c.layer)) : [];
  const next = nextUpgrade(s.upgrades, now);
  const scheduled = (next ? upgradeMembers(next, eips) : [])
    .filter((m) => m.stage === "Scheduled")
    .sort((a, b) => TRACKS.indexOf(a.track) - TRACKS.indexOf(b.track) || a.eip - b.eip);
  const readiness = STATUS_ORDER.map((st) => ({ st, n: scheduled.filter((m) => m.status === st).length })).filter((r) => r.n);
  // The upgrade whose list is still being argued over: the first with EIPs that aren't settled.
  const open = s.upgrades.find(
    (u) => u.kind === "meta" && u.slug !== next?.slug && upgradeStatus(u, now) !== "shipped" && upgradeMembers(u, eips).some((m) => m.stage !== "Scheduled"),
  );

  return (
    <>
      {lead ? (
        <WeekView week={lead.week} brief={lead.brief} events={lead.events} eips={eips} upgradeNames={upgradeNames} current={lead.week === thisWeek} signals={await notableInWeek(lead.week)} warnings={warnings} />
      ) : null}

      {next ? (
        <section className="band mt-16" aria-labelledby="next-h">
          <div className="wrap py-14">
            <h2 id="next-h" className="display text-[clamp(2.4rem,5vw,4rem)]">
              <Link href={`/upgrades/${next.slug}`} className="no-underline hover:underline">
                Next upgrade: {next.name}
              </Link>
            </h2>
            <p className="mt-3 max-w-[62ch] text-lg text-muted">
              {scheduled.length} core changes are scheduled.{" "}
              {readiness.length === 1 ? `All of them are in ${readiness[0]!.st}.` : readiness.map((r) => `${r.n} in ${r.st}`).join(", ") + "."}
            </p>
            <div className="mt-10">
              <UpgradeRoute activations={next.activations} now={now} />
            </div>
            {deadline && due.length ? (
              <p className="mt-8 max-w-[68ch] text-lg">
                {due.filter((c) => c.confirmed[deadline.id]).length} of {due.length} {deadline.layers.length === 1 ? `${deadline.layers[0]} clients` : "clients"} have a release that confirms the next
                deadline, {deadline.label.toLowerCase() === "glamsterdam" ? "Glamsterdam" : "the slashing pause"} on {fmtDate(deadline.timestamp)}. <Link href="/beyond#clients">Check yours</Link>.
              </p>
            ) : null}
            <div className="mt-10">
              <ChipGrid chips={scheduled.map((m) => ({ eip: m.eip, title: m.title, track: m.track, status: m.status }))} />
            </div>
          </div>
        </section>
      ) : null}

      <div className="wrap">
        {open ? (
          <Section id="on-deck" title={`Still being decided: ${open.name}`} aside={<Link href={`/upgrades/${open.slug}`}>See {open.name}</Link>}>
            <InclusionBoard members={upgradeMembers(open, eips)} upgradeName={open.name} />
          </Section>
        ) : null}

        <div className="grid grid-cols-1 gap-x-14 lg:grid-cols-2">
          <Section id="last-call" title="Last chance to comment">
            <LastCallWatch eips={s.eips} now={now} />
          </Section>
          <Section id="watchlist" title="EIPs you watch">
            <WatchlistPanel upgradeNames={upgradeNames} />
          </Section>
        </div>

        <Section id="weeks" title="Earlier weeks" aside={<SinceLastVisit times={list.flatMap((w) => w.events.map((e) => e.at))} />}>
          <EarlierWeeks
            weeks={list
              .filter((w) => w.week !== lead?.week)
              .slice(0, 8)
              .map((w) => ({ week: w.week, title: w.title, written: !!w.brief, changes: w.events.length }))}
          />
        </Section>

        <p className="mt-16 max-w-[70ch] text-lg">
          EIP Radar follows {sum.total} core proposals. {sum.inMotion} are being worked on, {sum.byStatus.Final} are final, and {sum.dead} stalled or were withdrawn.{" "}
          <Link href="/tracks">See the whole roadmap</Link> or <Link href="/eips">search every EIP</Link>.
        </p>
      </div>
    </>
  );
}
