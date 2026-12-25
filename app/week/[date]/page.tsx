import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WeekView } from "@/components/brief/week-view";
import { notableInWeek } from "@/lib/signals-data";
import { getWeeks } from "@/lib/week-data";

export const revalidate = 21600;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Params = { params: Promise<{ date: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { date } = await params;
  const w = (await getWeeks()).list.find((x) => x.week === date);
  return w ? { title: w.title, description: w.brief?.summary ?? `Every Core EIP change in the week of ${date}.` } : {};
}

export default async function WeekPage({ params }: Params) {
  const { date } = await params;
  const { list, eips, upgradeNames, thisWeek } = await getWeeks();
  const i = list.findIndex((w) => w.week === date);
  if (i === -1) notFound();
  const w = list[i]!;
  const [newer, older] = [list[i - 1], list[i + 1]];
  return (
    <>
      <WeekView week={w.week} brief={w.brief} events={w.events} eips={eips} upgradeNames={upgradeNames} current={w.week === thisWeek} signals={await notableInWeek(w.week)} />
      <nav aria-label="Other weeks" className="wrap mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2">
        {[
          { w: older, label: "Previous week" },
          { w: newer, label: "Next week" },
        ].map(({ w: x, label }) =>
          x ? (
            <Link key={label} href={`/week/${x.week}`} className="group block border-t-2 border-fg pt-3 no-underline">
              <span className="text-muted">{label}</span>
              <span className="mt-0.5 block text-xl leading-snug font-semibold group-hover:underline">{x.title}</span>
            </Link>
          ) : null,
        )}
      </nav>
    </>
  );
}
