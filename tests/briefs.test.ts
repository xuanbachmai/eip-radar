import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applyAnnounced } from "../lib/announced";
import { checkBrief, type Brief } from "../lib/brief-types";
import { autoHeadline, groupByWeek, isMajor, weekEnd, weekOf } from "../lib/weeks";
import type { ChangeEvent, Upgrade } from "../lib/types";

const dir = join(__dirname, "../content/briefs");

describe("written briefs", () => {
  it.each(readdirSync(dir))("%s is valid and named after its week", (f) => {
    const b = JSON.parse(readFileSync(join(dir, f), "utf8")) as Brief;
    expect(checkBrief(b)).toEqual([]);
    expect(f).toBe(`${b.week}.json`);
  });

  it("rejects a brief that is missing sources, actions or a Monday", () => {
    const b = JSON.parse(readFileSync(join(dir, "2026-12-21.json"), "utf8")) as Brief;
    const bad = structuredClone(b);
    bad.week = "2026-12-22";
    bad.items = bad.items.filter((i) => i.eip === 8560);
    bad.items[0]!.sources = [];
    bad.items[0]!.impact.stakers!.action = "";
    expect(checkBrief(bad)).toEqual(["week must be a Monday", "EIP-8560: stakers needs change and action", "EIP-8560: needs https sources"]);
  });
});

describe("weeks", () => {
  const ev = (at: string, from: string, to: string): ChangeEvent => ({ at, commit: "c", type: "status_change", eip: 1, title: "t", track: "merge", from, to });
  it("runs Monday to Sunday in UTC", () => {
    expect(weekOf("2026-12-20T23:59:59Z")).toBe("2026-12-14");
    expect(weekOf("2026-12-21T00:00:00Z")).toBe("2026-12-21");
    expect(weekEnd("2026-12-28")).toBe("2027-01-03");
  });
  it("groups newest first and spots major changes", () => {
    const a = ev("2026-12-15T00:00:00Z", "Stagnant", "Draft");
    const b = ev("2026-12-23T00:00:00Z", "Draft", "Last Call");
    expect([...groupByWeek([a, b]).keys()]).toEqual(["2026-12-21", "2026-12-14"]);
    expect([a, b].map(isMajor)).toEqual([false, true]);
    expect(autoHeadline([a])).toBe("1 EIP changed, no decisions");
    expect(autoHeadline([b])).toBe("1 EIP changed, including 1 decision");
    expect(autoHeadline([])).toBe("Nothing changed this week");
  });
});

describe("announced dates", () => {
  const up = (timestamp?: number): Upgrade => ({ slug: "x", name: "X", kind: "meta", eips: [], activations: [{ network: "Mainnet", key: "mainnet", ...(timestamp ? { timestamp } : {}) }] });
  const dates = [{ upgrade: "x", network: "mainnet", epoch: 5, timestamp: 1_800_000_000, source: "https://example.org" }];
  it("fills a missing date and says where it came from", () => {
    expect(applyAnnounced([up()], dates)[0]!.activations[0]).toMatchObject({ epoch: 5, timestamp: 1_800_000_000, announced: "https://example.org" });
  });
  it("gives way as soon as the EIP has its own date", () => {
    expect(applyAnnounced([up(1_700_000_000)], dates)[0]!.activations[0]).toEqual({ network: "Mainnet", key: "mainnet", timestamp: 1_700_000_000 });
  });
});
