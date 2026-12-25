"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AUDIENCES, AUDIENCE_LABEL, type Audience, type BriefItem } from "@/lib/brief-types";

type Lens = Audience | "everyone";
const KEY = "eip-radar:reader";

const LensContext = createContext<{ lens: Lens; setLens: (l: Lens) => void }>({ lens: "everyone", setLens: () => {} });

/** Remembers who the reader is, so the page can answer "what does this mean for me?" first. */
export function LensProvider({ children }: { children: ReactNode }) {
  const [lens, set] = useState<Lens>("everyone");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && (AUDIENCES as readonly string[]).includes(saved)) set(saved as Audience);
    } catch {
      /* storage blocked: everyone is the right default */
    }
  }, []);
  const setLens = (l: Lens) => {
    set(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* choice still applies to this page view */
    }
  };
  return <LensContext.Provider value={{ lens, setLens }}>{children}</LensContext.Provider>;
}

const OPTIONS: { value: Lens; label: string }[] = [{ value: "everyone", label: "Everyone" }, ...AUDIENCES.map((a) => ({ value: a, label: AUDIENCE_LABEL[a] }))];

export function LensPicker() {
  const { lens, setLens } = useContext(LensContext);
  return (
    <fieldset className="flex flex-wrap items-center gap-x-2 gap-y-2" data-testid="lens">
      <legend className="float-left mr-2 font-medium">Show what it means for</legend>
      {OPTIONS.map((o) => (
        <label
          key={o.value}
          className={`cursor-pointer border-2 border-sheet-ink px-3 py-1.5 text-[16px] font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-sheet-ink ${
            lens === o.value ? "bg-sheet-ink text-white" : "hover:bg-white/50"
          }`}
        >
          <input type="radio" name="lens" value={o.value} checked={lens === o.value} onChange={() => setLens(o.value)} className="sr-only" />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

function list(xs: string[]): string {
  return xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}

/** Who a change touches, what changes for them and what to do. Unaffected groups are named, not hidden. */
export function ImpactTable({ impact }: { impact: BriefItem["impact"] }) {
  const { lens } = useContext(LensContext);
  const affected = AUDIENCES.filter((a) => impact[a]);
  const untouched = AUDIENCES.filter((a) => !impact[a]);
  const rows = lens === "everyone" ? affected : affected.filter((a) => a === lens);
  const nobody = lens === "everyone" ? list(untouched.map((a) => (a === "holders" ? "ETH holders" : AUDIENCE_LABEL[a].toLowerCase()))) : "";

  if (lens !== "everyone" && !rows.length) {
    return (
      <p className="mt-6 border-t-2 border-fg pt-3 text-lg" data-testid="impact">
        <strong className="font-semibold">Nothing changes for {lens === "holders" ? "ETH holders" : AUDIENCE_LABEL[lens].toLowerCase()}.</strong>{" "}
        <span className="text-muted">It affects {list(affected.map((a) => (a === "holders" ? "ETH holders" : AUDIENCE_LABEL[a].toLowerCase())))}.</span>
      </p>
    );
  }
  return (
    <div className="mt-6" data-testid="impact">
      <table className="block w-full text-left sm:table">
        <thead className="sr-only sm:not-sr-only sm:table-header-group">
          <tr className="border-b-2 border-fg">
            <th scope="col" className="label w-40 pr-4 pb-1.5">
              Who
            </th>
            <th scope="col" className="label pr-6 pb-1.5">
              What changes
            </th>
            <th scope="col" className="label w-[34%] pb-1.5">
              What to do
            </th>
          </tr>
        </thead>
        <tbody className="block border-t-2 border-fg sm:table-row-group sm:border-0">
          {rows.map((a) => (
            <tr key={a} className="block border-b border-line py-3 align-top sm:table-row sm:py-0">
              <th scope="row" className="block text-lg leading-snug font-semibold sm:table-cell sm:py-3 sm:pr-4">
                {AUDIENCE_LABEL[a]}
              </th>
              <td className="block sm:table-cell sm:py-3 sm:pr-6">{impact[a]!.change}</td>
              <td className="mt-1 block font-semibold sm:table-cell sm:py-3">{impact[a]!.action}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {nobody ? <p className="mt-3 text-muted">No change for {nobody}.</p> : null}
    </div>
  );
}
