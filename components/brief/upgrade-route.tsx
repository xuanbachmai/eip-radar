import { fmtDate } from "@/lib/format";
import type { Activation } from "@/lib/types";

/**
 * An upgrade's path to mainnet, drawn like a line diagram: each network is a stop, filled once the
 * upgrade is live there. The order is real, testnets go first.
 */
export function UpgradeRoute({ activations, now, color = "var(--sheet)" }: { activations: Activation[]; now: number; color?: string }) {
  const far = Number.MAX_SAFE_INTEGER;
  const stops = [...activations].sort((a, b) => Number(a.key === "mainnet") - Number(b.key === "mainnet") || (a.timestamp ?? far) - (b.timestamp ?? far));
  const live = (a: Activation) => a.timestamp !== undefined && a.timestamp * 1000 <= now;
  return (
    <ol className="flex flex-col sm:flex-row" data-testid="route">
      {stops.map((a, i) => {
        const done = live(a);
        const next = stops[i + 1];
        const mainnet = a.key === "mainnet";
        return (
          <li key={a.key} className={`relative pb-8 pl-10 sm:pt-11 sm:pb-0 sm:pl-0 ${next ? "sm:flex-1" : ""}`}>
            {next ? (
              <>
                <span aria-hidden className="absolute top-3 left-[9px] h-full border-l-[6px] sm:hidden" style={{ borderColor: color, borderStyle: live(next) ? "solid" : "dotted" }} />
                <span aria-hidden className="absolute top-[9px] left-3 hidden w-full border-t-[6px] sm:block" style={{ borderColor: color, borderStyle: live(next) ? "solid" : "dotted" }} />
              </>
            ) : null}
            <span
              aria-hidden
              className="absolute top-0 left-0 h-6 w-6 rounded-full border-[5px]"
              style={{ borderColor: color, backgroundColor: done ? color : "var(--bg)" }}
            />
            <p className={`display ${mainnet ? "text-4xl" : "text-[28px]"}`}>{a.network}</p>
            <p className="mt-1 text-muted">{a.timestamp ? `${done ? "Live since" : "Starts"} ${fmtDate(a.timestamp)}` : "No date yet"}</p>
            {a.announced ? (
              <p className="max-w-[16rem] text-[15px] text-muted">
                <a href={a.announced}>Announced</a>, not yet in the EIP
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
