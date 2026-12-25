import { fmtDate, isoDay } from "@/lib/format";
import type { Signal } from "@/lib/signals";

const WHAT = { security: "Security", client: "Client release", compiler: "Compiler release", announcement: "Announcement" } as const;

type Row = { key: string; at: string; items: Signal[] };

/** Advisories a project publishes on one day become one line; everything else stands alone. */
function rows(signals: Signal[]): Row[] {
  const out = new Map<string, Row>();
  for (const s of signals) {
    const key = s.severity ? `${s.source}|${isoDay(s.at)}` : s.id;
    const r = out.get(key);
    if (r) r.items.push(s);
    else out.set(key, { key, at: s.at, items: [s] });
  }
  return [...out.values()];
}

/** `labelled` adds what kind of item each is; leave it off where the heading already says so. */
export function SignalList({ signals, labelled = false }: { signals: Signal[]; labelled?: boolean }) {
  return (
    <ul className="mt-4 border-t border-line">
      {rows(signals).map((r) => {
        const s = r.items[0]!;
        const high = r.items.filter((i) => i.severity === "high" || i.severity === "critical").length;
        return (
          <li key={r.key} className={`grid grid-cols-1 gap-x-6 border-b border-line py-2.5 ${labelled ? "sm:grid-cols-[7.5rem_9rem_minmax(0,1fr)]" : "sm:grid-cols-[7.5rem_minmax(0,1fr)]"}`}>
            <time dateTime={isoDay(r.at)} className="num text-muted">
              {fmtDate(r.at)}
            </time>
            {labelled ? <span className="text-muted">{WHAT[s.kind]}</span> : null}
            {r.items.length > 1 ? (
              <details>
                <summary className="cursor-pointer">
                  <strong className="font-semibold">{s.source}</strong> published {r.items.length} security advisories{high ? `, ${high} rated high` : ""}
                </summary>
                <ul className="mt-1.5 space-y-1.5 pb-1">
                  {r.items.map((i) => (
                    <li key={i.id}>
                      <a href={i.url}>{i.title}</a> <span className="text-muted">({i.severity})</span>
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              <span>
                <a href={s.url} className="font-medium">
                  {s.title}
                </a>
                <span className="text-muted">
                  {s.kind === "client" || s.kind === "compiler" || (!labelled && s.source === "Ethereum Foundation") ? "" : `, ${s.source}`}
                  {s.severity ? `, rated ${s.severity}` : ""}
                </span>
                {s.mandatory ? <span className="font-semibold text-signal"> Release notes say this update is mandatory</span> : null}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
