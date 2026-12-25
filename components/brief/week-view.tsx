// One week: the headline sheet, the explained changes and everything else that moved.

import Link from "next/link";
import { SignalList } from "@/components/beyond/signal-list";
import { ChangeList } from "@/components/dashboard/change-feed";
import type { Brief } from "@/lib/brief-types";
import { fmtDate } from "@/lib/format";
import type { Signal } from "@/lib/signals";
import type { ChangeEvent, CoreEip } from "@/lib/types";
import { autoHeadline, weekEnd } from "@/lib/weeks";
import { BriefItems } from "./brief-items";
import { CopyCitation } from "./copy-citation";
import { LensPicker, LensProvider } from "./lens";

export function WeekView({
  week,
  brief,
  events,
  eips,
  upgradeNames,
  current,
  signals,
  warnings = [],
}: {
  week: string;
  brief?: Brief;
  events: ChangeEvent[];
  eips: Map<number, CoreEip>;
  upgradeNames: Record<string, string>;
  current: boolean;
  /** What happened outside core EIPs that week. */
  signals: Signal[];
  /** Security warnings that still matter, shown before anything else. */
  warnings?: Signal[];
}) {
  const title = brief?.title ?? autoHeadline(events);
  const explained = new Set(brief?.items.flatMap((i) => i.eip ?? []));
  const rest = events.filter((e) => !("eip" in e) || !explained.has(e.eip));
  const range = `${fmtDate(week).replace(/ \d{4}$/, "")} to ${fmtDate(weekEnd(week))}`;

  return (
    <LensProvider>
      <section className="sheet" aria-labelledby="week-h">
        <div className="wrap pt-10 pb-9 sm:pt-14">
          {brief?.status === "draft" ? (
            <p className="mb-6 inline-block bg-sheet-ink px-3 py-1 font-medium text-white" data-testid="draft-note">
              Draft for review. This text is not on the public site until you approve it.
            </p>
          ) : null}
          <p className="text-lg font-medium">
            {current ? "This week, " : "Week of "}
            {range}
          </p>
          <h1 id="week-h" className="display mt-2 max-w-[17ch] text-[clamp(2.9rem,8vw,6.5rem)] leading-[0.94]">
            {title}
          </h1>
          <p className="mt-6 max-w-[62ch] text-xl">
            {brief?.summary ??
              (events.length
                ? "Nobody has written up this week yet. Every change is listed below with its date and source."
                : "No Core EIP moved. The last changes are in the earlier weeks below.")}
          </p>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            {brief ? <LensPicker /> : <span />}
            <CopyCitation text={`EIP Radar, "${title}", week of ${fmtDate(week)}.`} path={`/week/${week}`} />
          </div>
        </div>
      </section>
      <div className="wrap">
        {warnings.length ? (
          <aside aria-labelledby="warn-h" className="mt-8 border-l-[8px] border-signal bg-surface-2 px-5 py-4" data-testid="warnings">
            <h2 id="warn-h" className="font-semibold text-signal">
              Security warning
            </h2>
            <ul className="text-lg">
              {warnings.map((w) => (
                <li key={w.id}>
                  <a href={w.url} className="font-semibold">
                    {w.title}
                  </a>
                  , {w.source}, {fmtDate(w.at)}
                </li>
              ))}
            </ul>
          </aside>
        ) : null}
        {brief ? <BriefItems items={brief.items} eips={eips} upgradeNames={upgradeNames} /> : null}
        {rest.length ? (
          <section aria-labelledby="also-h" className={brief ? "border-t-2 border-fg pt-8" : "pt-10"} data-testid="change-feed">
            <h2 id="also-h" className="display text-[34px]">
              {brief ? "Also changed" : "Every change"}
            </h2>
            <ChangeList events={rest} names={upgradeNames} />
          </section>
        ) : null}
        {signals.length ? (
          <section aria-labelledby="beyond-h" className="mt-14" data-testid="beyond">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <h2 id="beyond-h" className="display text-[34px]">
                Beyond EIPs
              </h2>
              <Link href="/beyond">Clients, security and compilers</Link>
            </div>
            <SignalList signals={signals} labelled />
          </section>
        ) : null}
      </div>
    </LensProvider>
  );
}

export function EarlierWeeks({ weeks }: { weeks: { week: string; title: string; written: boolean; changes: number }[] }) {
  if (!weeks.length) return null;
  return (
    <ul className="border-t-2 border-fg">
      {weeks.map((w) => (
        <li key={w.week} className="border-b border-line">
          <Link href={`/week/${w.week}`} className="group grid grid-cols-1 gap-x-8 py-3 no-underline sm:grid-cols-[8rem_minmax(0,1fr)_7rem]">
            <span className="num text-muted">{fmtDate(w.week)}</span>
            <span className={`group-hover:underline ${w.written ? "text-lg leading-snug font-semibold" : ""}`}>{w.title}</span>
            <span className="num text-muted sm:text-right">
              {w.changes} change{w.changes === 1 ? "" : "s"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
