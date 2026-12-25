import { getSiteData } from "@/lib/data";
import { eipMap, upgradeMembers } from "@/lib/derive";
import { mainnetTimestamp } from "@/lib/forks";
import { fmtDate } from "@/lib/format";
import { OG_SIZE, OgNote, ogImage } from "@/lib/og";

export const alt = "Ethereum network upgrade on EIP Radar";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 21600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { snapshot } = await getSiteData();
  const u = snapshot.upgrades.find((x) => x.slug === slug);
  if (!u) return ogImage({ kicker: "", title: "Upgrade not found" });
  const n = upgradeMembers(u, eipMap(snapshot)).filter((m) => m.stage === "Scheduled").length;
  const ts = mainnetTimestamp(u);
  return ogImage({
    kicker: "Ethereum upgrade",
    title: u.name,
    children: <OgNote>{`${n} core changes. ${ts ? `Mainnet ${fmtDate(ts)}` : "No mainnet date yet"}`}</OgNote>,
  });
}
