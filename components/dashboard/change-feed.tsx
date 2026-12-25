import Link from "next/link";
import { statusColor, trackColor } from "@/lib/colors";
import { describeEvent, describeGroup, groupEvents, type EventGroup } from "@/lib/events";
import { fmtDate, isoDay } from "@/lib/format";
import type { ChangeEvent } from "@/lib/types";

/** Dated changes, bulk edits from one commit folded into one line. */
export function ChangeList({ events, names }: { events: ChangeEvent[]; names: Record<string, string> }) {
  const name = (s: string) => names[s] ?? s;
  return (
    <ul className="mt-4 border-t border-line">
      {groupEvents(events).map((g) => (
        <li key={g.key} className="grid grid-cols-1 gap-x-6 border-b border-line py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
          <time dateTime={isoDay(g.at)} className="num text-muted">
            {fmtDate(g.at)}
          </time>
          {g.events.length === 1 ? <Single e={g.events[0]!} name={name} /> : <Group g={g} name={name} />}
        </li>
      ))}
    </ul>
  );
}

function Commit({ sha }: { sha: string }) {
  return (
    <a href={`https://github.com/ethereum/EIPs/commit/${sha}`} className="ml-auto shrink-0 pl-2 font-mono text-[15px] text-muted" aria-label={`Commit ${sha.slice(0, 7)}`}>
      {sha.slice(0, 7)}
    </a>
  );
}

function Single({ e, name }: { e: ChangeEvent; name: (s: string) => string }) {
  const d = describeEvent(e, name);
  const track = "track" in e ? e.track : undefined;
  return (
    <div className="flex min-w-0 items-baseline gap-2">
      <div className="min-w-0 flex-1">
        {d.eip ? (
          <Link href={`/eips/${d.eip}`} className="num mr-1.5 font-semibold no-underline hover:underline">
            {track ? <span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-full align-middle" style={{ backgroundColor: trackColor(track) }} /> : null}
            EIP-{d.eip}
          </Link>
        ) : null}
        <span className="break-words">{d.subject}</span> <span className="text-muted">{d.text}</span>
      </div>
      <Commit sha={e.commit} />
    </div>
  );
}

function Group({ g, name }: { g: EventGroup; name: (s: string) => string }) {
  return (
    <details className="group">
      <summary className="flex min-w-0 cursor-pointer list-none items-baseline gap-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          {describeGroup(g, name)}
          <span className="ml-2 text-muted underline group-open:hidden">Show them</span>
          <span className="ml-2 hidden text-muted underline group-open:inline">Hide</span>
        </span>
        <Commit sha={g.commit} />
      </summary>
      <ul className="mt-2 mb-1 flex flex-wrap gap-1.5">
        {g.events.map((e, i) =>
          "eip" in e ? (
            <li key={i}>
              <Link
                href={`/eips/${e.eip}`}
                title={e.title}
                className="inline-flex items-center gap-1 border border-line bg-surface px-2 py-0.5 text-[15px] no-underline hover:border-line-strong"
              >
                {"track" in e && e.track ? <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: trackColor(e.track) }} /> : null}
                {e.type === "status_change" ? <span aria-hidden className="h-2 w-2" style={{ backgroundColor: statusColor(e.to) }} /> : null}
                <span className="num">{e.eip}</span>
                <span className="max-w-[240px] truncate text-muted">{e.title}</span>
              </Link>
            </li>
          ) : null,
        )}
      </ul>
    </details>
  );
}
