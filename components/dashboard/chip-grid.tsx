import Link from "next/link";
import { TRACK_LABEL, trackColor } from "@/lib/colors";
import { TRACKS, type Track } from "@/lib/types";

export interface GridChip {
  eip: number;
  title: string;
  track: Track;
  status: string;
}

/** An upgrade's EIPs grouped by roadmap track, like services grouped by line. */
export function ChipGrid({ chips }: { chips: GridChip[] }) {
  // A status every EIP shares is said once by the page, not repeated on each row.
  const mixed = new Set(chips.map((c) => c.status)).size > 1;
  return (
    <div className="columns-1 gap-x-12 sm:columns-2 lg:columns-3" data-testid="hero-grid">
      {TRACKS.filter((t) => chips.some((c) => c.track === t)).map((t) => (
        <section key={t} className="mb-8 break-inside-avoid">
          <h3 className="border-b-[6px] pb-1 text-lg font-semibold" style={{ borderColor: trackColor(t) }}>
            <Link href={`/tracks/${t}`} className="no-underline hover:underline">
              {TRACK_LABEL[t]}
            </Link>
          </h3>
          <ul>
            {chips
              .filter((c) => c.track === t)
              .map((c) => (
                <li key={c.eip} className="border-b border-line">
                  <Link href={`/eips/${c.eip}`} className="group grid grid-cols-[3.25rem_minmax(0,1fr)] py-1.5 leading-snug no-underline">
                    <span className="num font-semibold">{c.eip}</span>
                    <span className="group-hover:underline">
                      {c.title}
                      {mixed ? <span className="text-muted"> ({c.status})</span> : null}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
