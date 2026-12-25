// pnpm signals: refresh data/signals.json (everything EIP Radar follows besides EIPs).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { DEADLINES } from "../config/watch";
import { collectSignals } from "../lib/signals-fetch";
import type { Signals } from "../lib/signals";

const FILE = "data/signals.json";
const previous = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, "utf8")) as Signals) : undefined;
const { data, failed } = await collectSignals(previous, { token: process.env.GITHUB_TOKEN || undefined });
writeFileSync(FILE, JSON.stringify(data, null, 2) + "\n");

const known = new Set(previous?.signals.map((s) => s.id));
const added = data.signals.filter((s) => !known.has(s.id));
console.log(`${data.signals.length} signals, ${added.length} new; ${data.calls.length} calls; gas limit ${data.gasLimitM}M`);
for (const s of added.slice(0, 20)) console.log(`  ${s.at.slice(0, 10)} ${s.kind}${s.severity ? ` (${s.severity})` : ""}${s.mandatory ? " mandatory" : ""}: ${s.title}`);
for (const c of data.clients) console.log(`  ${c.name} ${c.version}: ${DEADLINES.map((d) => (d.layers.includes(c.layer) ? `${d.id} ${c.confirmed[d.id]?.version ?? "not confirmed"}` : "")).filter(Boolean).join(", ")}`);
for (const f of failed) console.warn(`⚠ ${f} (kept last known data)`);
