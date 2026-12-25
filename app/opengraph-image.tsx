import { fmtDate } from "@/lib/format";
import { OG_SIZE, OgNote, ogImage } from "@/lib/og";
import { getWeeks } from "@/lib/week-data";

export const alt = "What changed in Ethereum's core protocol this week, on EIP Radar";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 21600;

export default async function Image() {
  const { lead } = await getWeeks();
  return ogImage({
    kicker: lead ? `Week of ${fmtDate(lead.week)}` : "",
    title: lead?.title ?? "What changed in Ethereum this week",
    children: <OgNote>What changed, why it matters, who needs to act</OgNote>,
  });
}
