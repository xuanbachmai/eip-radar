import { describe, expect, it } from "vitest";
import { DEADLINES } from "../config/watch";
import {
  advisorySignals,
  clientState,
  isMandatory,
  isNotable,
  isStable,
  mergeSignals,
  parseBlogFeed,
  parseCalls,
  parseSolidityBugs,
  releaseSignals,
  type GitHubRelease,
  type Signal,
} from "../lib/signals";
import { collectSignals } from "../lib/signals-fetch";

const rel = (tag: string, at: string, body = "", prerelease = false): GitHubRelease => ({
  tag_name: tag,
  name: tag,
  body,
  html_url: `https://github.com/x/y/releases/tag/${tag}`,
  published_at: `${at}T00:00:00Z`,
  prerelease,
  draft: false,
});
const client = { name: "Geth", repo: "ethereum/go-ethereum", layer: "execution" as const };

describe("client readiness", () => {
  it("points at the first stable release that names the date, not the newest one", () => {
    const s = clientState(client, [
      rel("v1.3.0", "2026-12-28", "Small fixes"),
      rel("v1.2.0", "2026-12-23", "The fork is scheduled on **January 26, 2027, 02:40:23pm UTC**"),
      rel("v1.1.0", "2026-12-01", "Schedule Amsterdam on Hoodi"),
    ])!;
    expect(s.version).toBe("v1.3.0");
    expect(s.confirmed.glamsterdam?.version).toBe("v1.2.0");
  });

  it("never treats silence or a release candidate as ready", () => {
    const s = clientState(client, [rel("v2.0.0", "2026-12-20", "Performance work for Glamsterdam"), rel("v2.1.0-rc.1", "2026-12-24", "Mainnet epoch 505600"), rel("v2.1.0", "2026-12-25", "epoch 505600", true)])!;
    expect(s.version).toBe("v2.0.0");
    expect(s.confirmed).toEqual({});
  });

  it("only checks the deadlines that apply to the client's layer", () => {
    const s = clientState(client, [rel("v1.0.0", "2026-12-23", "EIP-8560, epoch 501248")])!;
    expect(s.confirmed).toEqual({});
  });

  it("recognises each deadline by epoch, timestamp or date", () => {
    const g = DEADLINES.find((d) => d.id === "glamsterdam")!.evidence;
    for (const ok of ["epoch 505,600", "`1800974423`", "26 January 2027", "Jan 26", "2027-01-26"]) expect(ok).toMatch(g);
    for (const no of ["epoch 5056001", "26 June", "Glamsterdam", "January 2027"]) expect(no).not.toMatch(g);
  });
});

describe("releases and advisories", () => {
  it("skips pre-releases, including ones GitHub does not flag", () => {
    expect([rel("v1.0.0", "2026-10-01"), rel("nightly", "2026-10-01"), rel("tests@v21.0.3", "2026-10-01"), rel("3.0.0-rc.5", "2026-10-01")].filter(isStable).map((r) => r.tag_name)).toEqual(["v1.0.0"]);
  });
  it("reads mandatory notices without tripping over 'not mandatory'", () => {
    expect(isMandatory("This is a **mandatory** upgrade")).toBe(true);
    expect(isMandatory("This release is not mandatory")).toBe(false);
  });
  it("keeps notable items and drops routine ones from weekly lists", () => {
    const routine = releaseSignals("Geth", "a/b", "client", [rel("v1.0.1", "2026-10-01")])[0]!;
    const must = releaseSignals("Geth", "a/b", "client", [rel("v1.0.2", "2026-10-02", "mandatory")])[0]!;
    const [low, high] = advisorySignals("Besu", [
      { ghsa_id: "A", summary: "a", severity: "low", html_url: "https://x", published_at: "2026-10-01T00:00:00Z" },
      { ghsa_id: "B", summary: "b", severity: "high", html_url: "https://x", published_at: "2026-10-01T00:00:00Z" },
    ]);
    expect([routine, must, low!, high!].map(isNotable)).toEqual([false, true, false, true]);
  });
});

describe("other sources", () => {
  const item = (title: string, cat: string, date = "Sun, 06 Dec 2026 00:00:00 GMT") =>
    `<item><title><![CDATA[${title}]]></title><link>https://blog.ethereum.org/en/${title.length}</link><pubDate>${date}</pubDate><category><![CDATA[${cat}]]></category></item>`;
  it("reads protocol and security posts from the blog and leaves out events", () => {
    const got = parseBlogFeed(item("A warning", "Security") + item("Devcon", "Events,Devcon") + item("Research &amp; more", "Research &amp; Development") + item("Old one!", "Security", "Sun, 01 Feb 2026 00:00:00 GMT"));
    expect(got.map((s) => [s.title, s.kind])).toEqual([
      ["A warning", "security"],
      ["Research & more", "announcement"],
    ]);
  });
  it("reads call titles and ignores other issues", () => {
    expect(
      parseCalls([
        { title: "All Core Devs - Execution (ACDE) #252, December 29, 2026", html_url: "u1" },
        { title: "All Core Devs - Testing (ACDT) #109, Dec 28, 2026", html_url: "u2" },
        { title: "Post Forkcast link on call issues once the page is live", html_url: "u3" },
      ]),
    ).toEqual([
      { title: "All Core Devs - Testing (ACDT) #109", date: "2026-12-28", url: "u2" },
      { title: "All Core Devs - Execution (ACDE) #252", date: "2026-12-29", url: "u1" },
    ]);
  });
  it("keeps this year's and last year's compiler bugs", () => {
    const bug = (uid: string) => ({ uid, name: uid, summary: "``x`` breaks", severity: "low" });
    expect(parseSolidityBugs([bug("SOL-2026-2"), bug("SOL-2025-1"), bug("SOL-2022-1")], 2026).map((b) => b.id)).toEqual(["SOL-2026-2", "SOL-2025-1"]);
    expect(parseSolidityBugs([bug("SOL-2026-2")], 2026)[0]!.summary).toBe("x breaks");
  });
  it("keeps the last known data when every source is down", async () => {
    const old: Signal = { id: "x", at: "2026-12-06T00:00:00.000Z", kind: "security", source: "Ethereum Foundation", title: "t", url: "https://x" };
    const previous = { signals: [old], clients: [], solidityBugs: [], calls: [{ title: "c", date: "2026-12-29", url: "u" }], gasLimitM: 60 };
    const { data, failed } = await collectSignals(previous, { fetch: async () => new Response("", { status: 404 }), backoffMs: 1 });
    expect(data).toEqual(previous);
    expect(failed.length).toBeGreaterThan(10);
  });
  it("updates an item in place instead of listing it twice", () => {
    const a: Signal = { id: "x", at: "2026-12-06T00:00:00Z", kind: "security", source: "s", title: "old", url: "u" };
    expect(mergeSignals([a], [{ ...a, title: "new" }]).map((s) => s.title)).toEqual(["new"]);
  });
});
