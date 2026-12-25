import Link from "next/link";
import { fmtDate } from "@/lib/format";
import type { CoreEip } from "@/lib/types";

/** Last Call EIPs still open for comment, soonest first. Ones past their deadline are folded away. */
export function LastCallWatch({ eips, now }: { eips: CoreEip[]; now: number }) {
  const today = new Date(now).toISOString().slice(0, 10);
  const all = eips.filter((e) => e.status === "Last Call").sort((a, b) => (a.lastCallDeadline ?? "9").localeCompare(b.lastCallDeadline ?? "9"));
  const open = all.filter((e) => !e.lastCallDeadline || e.lastCallDeadline >= today);
  const past = all.filter((e) => e.lastCallDeadline && e.lastCallDeadline < today).reverse();
  return (
    <div data-testid="last-call">
      {open.length ? <Rows list={open} prefix="Until" /> : <p className="border-t-2 border-fg pt-3">No proposal is open for final comments.</p>}
      {past.length ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-muted">
            {past.length} more passed {past.length === 1 ? "its" : "their"} deadline but {past.length === 1 ? "is" : "are"} not final yet
          </summary>
          <Rows list={past} prefix="Closed" />
        </details>
      ) : null}
    </div>
  );
}

function Rows({ list, prefix }: { list: CoreEip[]; prefix: string }) {
  return (
    <ul className="mt-2 border-t-2 border-fg">
      {list.map((e) => (
        <li key={e.eip} className="border-b border-line">
          <Link href={`/eips/${e.eip}`} className="group grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-2 py-2 leading-snug no-underline sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]">
            <span className="num font-semibold">{e.eip}</span>
            <span className="group-hover:underline">{e.title.replace(/`/g, "")}</span>
            <span className="num col-start-2 text-muted sm:col-start-auto">{e.lastCallDeadline ? `${prefix} ${fmtDate(e.lastCallDeadline)}` : "No deadline set"}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
