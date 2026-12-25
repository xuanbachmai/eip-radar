import type { Metadata } from "next";
import Link from "next/link";
import { LINEAGES } from "@/config/lineages";
import { TRACK_META } from "@/config/tracks";
import { PageHeader, Section } from "@/components/ui/stat";
import { AuthorActivity } from "@/components/viz/author-activity";
import { CreationStream } from "@/components/viz/creation-stream";
import { LineageChains, resolveLineage } from "@/components/viz/lineage-chains";
import { PipelineFlow } from "@/components/viz/pipeline-flow";
import { TrackStatusMatrix } from "@/components/viz/track-status-matrix";
import { trackColor } from "@/lib/colors";
import { getSiteData } from "@/lib/data";
import { authorActivity, creationByYear, eipMap } from "@/lib/derive";
import { summarise } from "@/lib/summary";
import { TRACKS } from "@/lib/types";
import { flowCounts, matrixRows } from "@/lib/views";

export const revalidate = 21600;
export const metadata: Metadata = { title: "Roadmap tracks", description: "Core EIPs mapped onto Merge, Surge, Scourge, Verge, Purge and Splurge." };

export default async function TracksPage() {
  const { snapshot: s } = await getSiteData();
  const sum = summarise(s);
  const eips = eipMap(s);
  const index = new Map(s.index.map((i) => [i.eip, i]));
  const year = new Date().getUTCFullYear();

  return (
    <>
      <PageHeader title="Roadmap">
        Ethereum's long-term plan has six tracks. Every core proposal is filed under one of them, plus one for old proof-of-work changes.{" "}
        <Link href="/about#classification">How proposals are sorted</Link>.
      </PageHeader>
      <div className="wrap pt-10">

      <ul className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
        {TRACKS.map((t) => (
          <li key={t} className="border-b border-line">
            <Link href={`/tracks/${t}`} className="group grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-x-4 py-4 no-underline">
              <span aria-hidden className="h-2 self-center" style={{ backgroundColor: trackColor(t) }} />
              <span>
                <span className="display block text-[28px] group-hover:underline">{TRACK_META[t].label}</span>
                <span className="mt-1 block text-muted">{TRACK_META[t].summary}</span>
              </span>
              <span className="num text-muted">{sum.byTrack[t]} EIPs</span>
            </Link>
          </li>
        ))}
      </ul>

      <Section id="pipeline" title="Where proposals end up">
        <PipelineFlow counts={flowCounts(s.eips)} />
        <p className="mt-3 max-w-[70ch] text-muted">
          Paths are inferred from each EIP&apos;s current status. The repository records where an EIP is, not the route it took.
        </p>
      </Section>

      <Section id="matrix" title="How far each track has got">
        <TrackStatusMatrix rows={matrixRows(s.eips)} caption="Each bar is 100% of a track's Core EIPs; totals on the right." />
      </Section>

      <Section id="creation" title="Proposals created per year">
        <CreationStream all={creationByYear(s.eips, TRACKS)} survivors={creationByYear(s.eips, TRACKS, true)} currentYear={year} />
      </Section>

      <Section id="lineages" title="What replaced what">
        <LineageChains chains={LINEAGES.map((l) => ({ lineage: l, steps: resolveLineage(l, eips, index) }))} />
      </Section>

      <Section id="authors" title="Most active authors">
        <AuthorActivity rows={authorActivity(s.eips, 20)} />
      </Section>
      </div>
    </>
  );
}
