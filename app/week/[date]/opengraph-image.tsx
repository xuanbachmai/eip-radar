import { fmtDate } from "@/lib/format";
import { OG_SIZE, OgNote, ogImage } from "@/lib/og";
import { getWeeks } from "@/lib/week-data";

export const alt = "One week of Ethereum core changes, on EIP Radar";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 21600;

export default async function Image({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const w = (await getWeeks()).list.find((x) => x.week === date);
  if (!w) return ogImage({ kicker: "", title: "Week not found" });
  return ogImage({ kicker: `Week of ${fmtDate(w.week)}`, title: w.title, children: <OgNote>What changed, why it matters, who needs to act</OgNote> });
}
