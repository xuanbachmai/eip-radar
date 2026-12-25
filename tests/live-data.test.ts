// The only tests the snapshot workflow runs against freshly synced data, so they assert structure,
// never facts: any EIP can change status, stage or upgrade upstream. Tests of specific values belong
// in the other files, against tests/fixtures.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseJsonl } from "../lib/diff";
import { guardSnapshot } from "../lib/pipeline";
import { buildRows } from "../lib/rows";
import type { Signals } from "../lib/signals";
import { STAGES, STATUSES, TRACKS, type Snapshot } from "../lib/types";

const data = (f: string) => join(__dirname, "../data", f);

describe.runIf(existsSync(data("snapshot.json")))("committed data", () => {
  const s = JSON.parse(readFileSync(data("snapshot.json"), "utf8")) as Snapshot;
  const changes = parseJsonl(readFileSync(data("changes.jsonl"), "utf8"));

  it("passes the snapshot guard", () => {
    expect(() => guardSnapshot(s)).not.toThrow();
  });

  it("has well-formed, unique EIPs", () => {
    expect(new Set(s.eips.map((e) => e.eip)).size).toBe(s.eips.length);
    for (const e of s.eips) {
      expect(STATUSES, `EIP-${e.eip}`).toContain(e.status);
      expect(TRACKS, `EIP-${e.eip}`).toContain(e.track);
      expect(e.title, `EIP-${e.eip}`).not.toBe("");
      expect(Date.parse(e.created), `EIP-${e.eip} created`).not.toBeNaN();
    }
  });

  it("lists each EIP once per upgrade, at a known stage", () => {
    for (const u of s.upgrades) {
      expect(new Set(u.eips.map((e) => e.eip)).size, u.slug).toBe(u.eips.length);
      for (const e of u.eips) expect(STAGES, `${u.slug} EIP-${e.eip}`).toContain(e.stage);
    }
  });

  it("has a readable change log and builds every row", () => {
    for (const c of changes) expect(Date.parse(c.at)).not.toBeNaN();
    expect(buildRows(s, changes)).toHaveLength(s.eips.length);
  });

  it("has well-formed signals from outside the EIPs", () => {
    const g = JSON.parse(readFileSync(data("signals.json"), "utf8")) as Signals;
    expect(new Set(g.signals.map((x) => x.id)).size).toBe(g.signals.length);
    for (const x of g.signals) {
      expect(Date.parse(x.at), x.id).not.toBeNaN();
      expect(x.url, x.id).toMatch(/^https:\/\//);
      expect(x.title, x.id).not.toBe("");
    }
  });
});
