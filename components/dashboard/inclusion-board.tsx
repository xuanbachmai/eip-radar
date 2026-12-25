import Link from "next/link";
import { TRACK_LABEL, trackColor } from "@/lib/colors";
import type { UpgradeMember } from "@/lib/derive";
import { TRACKS, type Stage } from "@/lib/types";

const COLUMNS: { stage: Stage; hint: string }[] = [
  { stage: "Scheduled", hint: "Going in, unless something breaks" },
  { stage: "Considered", hint: "Client teams are weighing it up" },
  { stage: "Proposed", hint: "Someone has asked for it" },
];

/** What is in, what might be, and what was turned down for an upgrade (stages from EIP-7723). */
export function InclusionBoard({ members, upgradeName }: { members: UpgradeMember[]; upgradeName: string }) {
  const at = (stage: Stage) => members.filter((m) => m.stage === stage).sort((a, b) => TRACKS.indexOf(a.track) - TRACKS.indexOf(b.track) || a.eip - b.eip);
  const declined = at("Declined");
  return (
    <div data-testid="inclusion-board">
      <div className="grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-3">
        {COLUMNS.map(({ stage, hint }) => {
          const list = at(stage);
          return (
            <section key={stage} aria-label={`${stage}: ${list.length}`}>
              <header className="border-b-2 border-fg pb-2">
                <h3 className="flex items-baseline justify-between text-xl font-semibold">
                  {stage} <span className="num">{list.length}</span>
                </h3>
                <p className="text-muted">{hint}</p>
              </header>
              <Eips list={list} />
            </section>
          );
        })}
      </div>
      {declined.length ? (
        <details className="mt-8 border-t border-line pt-3">
          <summary className="cursor-pointer font-semibold">
            Declined for {upgradeName}: {declined.length} EIPs
          </summary>
          <div className="mt-2 gap-x-10 md:columns-3">
            <Eips list={declined} />
          </div>
        </details>
      ) : null}
    </div>
  );
}

function Eips({ list }: { list: UpgradeMember[] }) {
  if (!list.length) return <p className="py-2 text-muted">None right now.</p>;
  return (
    <ul>
      {list.map((m) => (
        <li key={m.eip} className="break-inside-avoid border-b border-line">
          <Link href={`/eips/${m.eip}`} className="group grid grid-cols-[14px_3.25rem_minmax(0,1fr)] items-baseline py-1.5 leading-snug no-underline">
            <span className="h-3 w-[5px] self-center" style={{ backgroundColor: trackColor(m.track) }} role="img" aria-label={`${TRACK_LABEL[m.track]} track`} />
            <span className="num font-semibold">{m.eip}</span>
            <span className="group-hover:underline">{m.title.replace(/`/g, "")}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
