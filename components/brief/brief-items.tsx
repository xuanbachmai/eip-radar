import Link from "next/link";
import { TRACK_LABEL, trackColor } from "@/lib/colors";
import type { BriefItem } from "@/lib/brief-types";
import { fmtDateTimeUtc } from "@/lib/format";
import type { CoreEip } from "@/lib/types";
import { ImpactTable } from "./lens";

const SIZE = { low: "Small change", medium: "Medium change", high: "Big change" } as const;

export function BriefItems({ items, eips, upgradeNames }: { items: BriefItem[]; eips: Map<number, CoreEip>; upgradeNames: Record<string, string> }) {
  return (
    <div>
      {items.map((item) => {
        const eip = item.eip ? eips.get(item.eip) : undefined;
        return (
          <article key={item.eip ?? item.upgrade ?? item.topic?.name} className="grid grid-cols-1 gap-x-10 gap-y-4 border-b border-line py-12 first:pt-10 last:border-0 lg:grid-cols-[220px_minmax(0,1fr)]" data-testid="brief-item">
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 lg:block">
              {item.topic ? (
                <p className="display text-[40px]">{item.topic.name}</p>
              ) : item.upgrade ? (
                <Link href={`/upgrades/${item.upgrade}`} className="display block text-[40px] no-underline hover:underline">
                  {upgradeNames[item.upgrade] ?? item.upgrade}
                </Link>
              ) : (
                <Link href={`/eips/${item.eip}`} className="display num block text-[56px] no-underline hover:underline" aria-label={`EIP-${item.eip}`}>
                  {item.eip}
                </Link>
              )}
              {eip ? (
                <p className="flex items-center gap-2 lg:mt-2">
                  <span aria-hidden className="h-1.5 w-6" style={{ backgroundColor: trackColor(eip.track) }} />
                  {TRACK_LABEL[eip.track]}
                </p>
              ) : null}
              <p className="text-muted lg:mt-1">{eip ? eip.status : (item.topic?.kind ?? "Network upgrade")}</p>
            </div>
            <div className="min-w-0">
              <h2 className="display text-[clamp(1.9rem,3.4vw,2.6rem)]">{item.headline}</h2>
              <p className="mt-4 max-w-[70ch] text-lg">{item.what}</p>
              <h4 className="mt-5 font-semibold">Why it matters</h4>
              <p className="mt-0.5 max-w-[70ch]">{item.why}</p>
              <ImpactTable impact={item.impact} />
              <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                <div>
                  <dt className="font-semibold">{SIZE[item.size]}</dt>
                  <dd className="text-muted">{item.sizeReason}</dd>
                </div>
                <div>
                  <dt className="font-semibold">How certain it is</dt>
                  <dd className="text-muted">{item.certainty}</dd>
                </div>
              </dl>
              <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1">
                {item.sources.map((s) => (
                  <a key={s.url} href={s.url}>
                    {s.label}
                  </a>
                ))}
                {item.deadline ? <span className="font-semibold text-signal">Takes effect {fmtDateTimeUtc(item.deadline)}</span> : null}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
