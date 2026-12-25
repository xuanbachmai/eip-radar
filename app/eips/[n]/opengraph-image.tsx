import { TRACK_LABEL } from "@/lib/colors";
import { getSiteData } from "@/lib/data";
import { memberships } from "@/lib/derive";
import { OG_SIZE, OgNote, ogImage, trackHex } from "@/lib/og";

export const alt = "Core EIP on EIP Radar";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 21600;

export default async function Image({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const { snapshot } = await getSiteData();
  const e = snapshot.eips.find((x) => x.eip === Number(n));
  if (!e) return ogImage({ kicker: `EIP-${n}`, title: "Not a core EIP" });
  const last = memberships(e.eip, snapshot.upgrades).at(-1);
  const where = last ? `, ${last.status === "shipped" ? "shipped in" : `${last.stage.toLowerCase()} for`} ${last.name}` : "";
  return ogImage({
    kicker: `EIP-${e.eip}`,
    title: e.title.replace(/`/g, ""),
    children: <OgNote bar={trackHex(e.track)}>{`${TRACK_LABEL[e.track]}, ${e.status}${where}`}</OgNote>,
  });
}
