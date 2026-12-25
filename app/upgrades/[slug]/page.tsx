import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImpactTable, LensProvider } from "@/components/brief/lens";
import { UpgradeRoute } from "@/components/brief/upgrade-route";
import { InclusionBoard } from "@/components/dashboard/inclusion-board";
import { EipNumber, StagePill, StatusPill, TrackPill } from "@/components/ui/pills";
import { PageHeader, Section, Stat } from "@/components/ui/stat";
import { DataTable } from "@/components/viz/frame";
import { TRACK_LABEL, trackColor } from "@/lib/colors";
import { briefItemsFor } from "@/lib/briefs";
import { getSiteData } from "@/lib/data";
import { eipMap, upgradeMembers, upgradeStatus } from "@/lib/derive";
import { mainnetTimestamp } from "@/lib/forks";
import { fmtDate, fmtDateTimeUtc } from "@/lib/format";
import { trackMix } from "@/lib/views";
import type { Stage } from "@/lib/types";

export const revalidate = 21600;

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { snapshot } = await getSiteData();
  return snapshot.upgrades.map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { snapshot } = await getSiteData();
  const u = snapshot.upgrades.find((x) => x.slug === slug);
  return { title: u ? u.name : "Upgrade" };
}

const STAGES: Stage[] = ["Scheduled", "Considered", "Proposed", "Declined"];

export default async function UpgradePage({ params }: Params) {
  const { slug } = await params;
  const { snapshot: s } = await getSiteData();
  const u = s.upgrades.find((x) => x.slug === slug);
  if (!u) notFound();
  const explained = await briefItemsFor(u.slug);
  const now = Date.now();
  const eips = eipMap(s);
  const members = upgradeMembers(u, eips);
  const state = upgradeStatus(u, now);
  const ts = mainnetTimestamp(u);
  const mix = trackMix(u, eips);
  const others = u.eips.filter((m) => !eips.has(m.eip));
  // An undated blob fork has no known place in the order, so it is never shown as before or after.
  const ordered = s.upgrades.filter((x) => x.slug === u.slug || x.kind !== "bpo" || mainnetTimestamp(x) !== undefined);
  const idx = ordered.findIndex((x) => x.slug === u.slug);
  const [prev, next] = u.kind === "bpo" && !ts ? [] : [ordered[idx - 1], ordered[idx + 1]];
  const index = new Map(s.index.map((i) => [i.eip, i]));

  return (
    <>
      <PageHeader
        nav={
          <nav className="flex flex-wrap justify-between gap-x-6" aria-label="Adjacent upgrades">
            {prev ? <Link href={`/upgrades/${prev.slug}`}>Before: {prev.name}</Link> : <span />}
            {next ? <Link href={`/upgrades/${next.slug}`}>After: {next.name}</Link> : <span />}
          </nav>
        }
        title={
          <>
            {u.name}
            {u.mascot ? <span className="ml-4 align-middle font-sans text-xl font-medium">{u.mascot}</span> : null}
          </>
        }
      >
        {u.parent ? (
          <>
            Scheduled alongside <Link href={`/upgrades/${u.parent}`}>{s.upgrades.find((x) => x.slug === u.parent)?.name}</Link>.{" "}
          </>
        ) : null}
        {u.metaEip ? (
          <>
            Planned in <EipNumber n={u.metaEip} />, currently {u.metaStatus}.
          </>
        ) : null}
      </PageHeader>
      <div className="wrap pt-10">
      {u.activations.length > 1 ? (
        <div className="mb-12">
          <UpgradeRoute activations={u.activations} now={now} color="var(--fg)" />
        </div>
      ) : null}

      {explained[0] ? (
        <LensProvider>
          <section aria-labelledby="impact-h" className="mb-14 max-w-[1000px]">
            <h2 id="impact-h" className="display text-[34px]">
              What it means for you
            </h2>
            <p className="mt-4 max-w-[70ch] text-lg">{explained[0].item.why}</p>
            <ImpactTable impact={explained[0].item.impact} />
            <p className="mt-4 text-muted">
              From <Link href={`/week/${explained[0].brief.week}`}>the week of {fmtDate(explained[0].brief.week)}</Link>
              {explained[0].brief.status === "draft" ? ", still a draft" : ""}.
            </p>
          </section>
        </LensProvider>
      ) : null}

      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        {u.activations.length > 1 ? null : <Stat label="Live on mainnet" value={ts ? fmtDate(ts) : "Not set"} />}
        <Stat label={state === "shipped" ? "Core EIPs shipped" : "Core EIPs scheduled"} value={members.filter((m) => m.stage === "Scheduled").length} />
        {u.blobParams ? <Stat label="Blobs target / max" value={`${u.blobParams.target ?? "TBD"} / ${u.blobParams.max ?? "TBD"}`} /> : null}
        {members.some((m) => m.stage !== "Scheduled") ? (
          <Stat label="Under consideration" value={members.filter((m) => m.stage === "Considered" || m.stage === "Proposed").length} note="Considered or proposed" />
        ) : null}
      </div>

      {mix.length ? (
        <Section id="mix" title="Which roadmap tracks it serves">
          <div className="flex h-4 w-full overflow-hidden" role="img" aria-label={mix.map((m) => `${TRACK_LABEL[m.track]} ${m.n}`).join(", ")}>
            {mix.map((m) => (
              <span key={m.track} style={{ flex: m.n, backgroundColor: trackColor(m.track) }} className="border-r border-surface last:border-0" />
            ))}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[16px]">
            {mix.map((m) => (
              <li key={m.track} className="flex items-center gap-1.5">
                <TrackPill track={m.track} link /> <span className="num text-muted">{m.n}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[15px] text-muted">Across all listed Core EIPs, every stage.</p>
        </Section>
      ) : null}

      {members.some((m) => m.stage !== "Scheduled") ? (
        <Section id="board" title="What has been decided">
          <InclusionBoard members={members} upgradeName={u.name} />
        </Section>
      ) : null}

      {STAGES.slice(0, 1).map((st) => {
        const list = members.filter((m) => m.stage === st);
        if (!list.length) return null;
        return (
          <Section key={st} id={st.toLowerCase()} title={state === "shipped" && st === "Scheduled" ? "Included EIPs" : `${st} for this upgrade`} aside={`${list.length}`}>
            <ul className="divide-y divide-line/70 border-y border-line/70">
              {list.map((m) => (
                <li key={m.eip} className="grid grid-cols-[72px_1fr] items-baseline gap-x-3 gap-y-1 py-2 text-[16px] sm:grid-cols-[72px_1fr_110px_110px]">
                  <EipNumber n={m.eip} />
                  <span className="min-w-0">{m.title}</span>
                  <span className="col-start-2 sm:col-start-auto">
                    <StatusPill status={m.status} />
                  </span>
                  <span className="col-start-2 sm:col-start-auto">
                    <TrackPill track={m.track} />
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        );
      })}

      {others.length ? (
        <Section id="other" title="Other listed EIPs" aside="Networking and informational, not core">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[16px]">
            {others.map((m) => (
              <li key={m.eip}>
                <a href={`https://eips.ethereum.org/EIPS/eip-${m.eip}`} className="num">
                  EIP-{m.eip}
                </a>{" "}
                <span className="text-muted">{index.get(m.eip)?.title}</span> <StagePill stage={m.stage} shipped={state === "shipped"} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {u.activations.length ? (
        <Section id="activation" title="Activation">
          <div className="overflow-x-auto">
            <DataTable
              columns={["Network", "Epoch", "Timestamp", "Time (UTC)", "Fork ID"]}
              numeric={[1, 2, 4]}
              rows={u.activations.map((a) => [
                a.network,
                a.epoch ?? "—",
                a.timestamp ?? "—",
                a.timestamp ? fmtDateTimeUtc(a.timestamp) : "not set",
                a.forkId ?? "—",
              ])}
            />
          </div>
          {u.kind === "legacy" ? <p className="mt-2 text-[15px] text-muted">Pre-Dencun upgrades carry the mainnet date only.</p> : null}
        </Section>
      ) : null}
      </div>
    </>
  );
}
