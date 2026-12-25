import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cache } from "react";
import { EMPTY_SIGNALS, isNotable, type Signal, type Signals } from "./signals";
import { weekOf } from "./weeks";

/** Committed by the snapshot Action every 6 hours; see scripts/signals.ts. */
export const getSignals = cache(async (): Promise<Signals> => {
  const raw = await readFile(join(process.cwd(), "data", "signals.json"), "utf8").catch(() => null);
  return raw ? (JSON.parse(raw) as Signals) : EMPTY_SIGNALS;
});

export async function notableInWeek(week: string): Promise<Signal[]> {
  return (await getSignals()).signals.filter((s) => isNotable(s) && weekOf(s.at) === week);
}

/** Foundation security warnings from the last `days`: they stay relevant long after their week. */
export async function openWarnings(now: number, days = 60): Promise<Signal[]> {
  return (await getSignals()).signals.filter((s) => s.kind === "security" && s.source === "Ethereum Foundation" && now - Date.parse(s.at) < days * 86_400_000);
}
