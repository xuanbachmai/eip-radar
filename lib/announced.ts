// Activation dates that are official but not yet written into the upgrade's Hardfork Meta EIP, which
// can lag by weeks. The EIP always wins: an entry stops applying once the EIP has its own date.

import announced from "../content/announced.json";
import type { Upgrade } from "./types";

export interface AnnouncedDate {
  upgrade: string;
  network: string;
  epoch: number;
  timestamp: number;
  source: string;
}

export function applyAnnounced(upgrades: Upgrade[], dates: AnnouncedDate[] = announced): Upgrade[] {
  return upgrades.map((u) => {
    const mine = dates.filter((d) => d.upgrade === u.slug);
    if (!mine.length) return u;
    return {
      ...u,
      activations: u.activations.map((a) => {
        const d = mine.find((x) => x.network === a.key);
        return d && a.timestamp === undefined ? { ...a, epoch: d.epoch, timestamp: d.timestamp, announced: d.source } : a;
      }),
    };
  });
}
