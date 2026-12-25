import type { Metadata } from "next";
import { Suspense } from "react";
import { Explorer } from "@/components/explorer/explorer";
import { PageHeader } from "@/components/ui/stat";
import { getSiteData } from "@/lib/data";
import { buildRows } from "@/lib/rows";

export const revalidate = 21600;
export const metadata: Metadata = { title: "Explorer", description: "Search and filter every Core EIP." };

export default async function ExplorerPage() {
  const { snapshot: s, changes } = await getSiteData();
  const rows = buildRows(s, changes);
  const upgrades = s.upgrades.filter((u) => u.eips.length).map((u) => ({ slug: u.slug, name: u.name }));
  return (
    <>
      <PageHeader title="All EIPs">
        Search all {rows.length} core proposals. Select one to read a summary. Filters are saved in the address, so you can share a view.
      </PageHeader>
      <div className="wrap pt-10">
      <Suspense fallback={<div className="h-[70vh] border border-line bg-surface" />}>
        <Explorer rows={rows} upgrades={upgrades} />
      </Suspense>
      </div>
    </>
  );
}
