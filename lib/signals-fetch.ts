// Collects lib/signals.ts data. Every source fails on its own: one that is down keeps its last
// known data, so a broken feed never empties the page or blocks the EIP sync.

import { CLIENTS, COMPILERS } from "../config/watch";
import { fetchWithRetry, type GitHubOptions } from "./github";
import {
  EMPTY_SIGNALS,
  advisorySignals,
  clientState,
  mergeSignals,
  parseBlogFeed,
  parseCalls,
  parseSolidityBugs,
  releaseSignals,
  type ClientState,
  type GitHubRelease,
  type Signal,
  type Signals,
} from "./signals";

export async function collectSignals(previous: Signals = EMPTY_SIGNALS, opts: GitHubOptions = {}): Promise<{ data: Signals; failed: string[] }> {
  const failed: string[] = [];
  const fresh: Signal[] = [];
  const get = async (url: string, init: RequestInit = {}) => {
    const res = await fetchWithRetry(url, { ...init, signal: AbortSignal.timeout(30_000) }, { maxRetries: 2, ...opts });
    if (!res.ok) throw new Error(`${res.status}`);
    return res;
  };
  const gh = async <T>(path: string) =>
    (await (
      await get(`https://api.github.com/${path}`, {
        headers: { Accept: "application/vnd.github+json", "User-Agent": "eip-radar", ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) },
      })
    ).json()) as T;
  const attempt = async <T>(name: string, fallback: T, run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } catch (err) {
      failed.push(`${name}: ${(err as Error).message}`);
      return fallback;
    }
  };

  const clients = Promise.all(
    CLIENTS.map((c) =>
      attempt<ClientState | undefined>(c.name, previous.clients.find((p) => p.name === c.name), async () => {
        const releases = await gh<GitHubRelease[]>(`repos/${c.repo}/releases?per_page=30`);
        fresh.push(...releaseSignals(c.name, c.repo, "client", releases));
        return clientState(c, releases);
      }),
    ),
  );
  const advisories = [...CLIENTS, { name: "Vyper", repo: "vyperlang/vyper" }].map((c) =>
    attempt(`${c.name} advisories`, undefined, async () => {
      fresh.push(...advisorySignals(c.name, await gh(`repos/${c.repo}/security-advisories?state=published&per_page=50`)));
    }),
  );
  const compilers = COMPILERS.map((c) =>
    attempt(c.name, undefined, async () => {
      fresh.push(...releaseSignals(c.name, c.repo, "compiler", await gh<GitHubRelease[]>(`repos/${c.repo}/releases?per_page=30`)));
    }),
  );
  const blog = attempt("Ethereum Foundation blog", undefined, async () => {
    const items = parseBlogFeed(await (await get("https://blog.ethereum.org/en/feed.xml")).text());
    if (!items.length) throw new Error("feed had no matching posts");
    fresh.push(...items);
  });
  const bugs = attempt("Solidity bug list", previous.solidityBugs, async () =>
    parseSolidityBugs(await (await get("https://raw.githubusercontent.com/argotorg/solidity/develop/docs/bugs.json")).json(), new Date().getUTCFullYear()),
  );
  const calls = attempt("Core developer calls", previous.calls, async () => parseCalls(await gh("repos/ethereum/pm/issues?state=open&labels=ACD&per_page=30")));
  const gas = attempt("Gas limit", previous.gasLimitM, async () => {
    const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getBlockByNumber", params: ["latest", false] });
    const res = await get("https://ethereum-rpc.publicnode.com", { method: "POST", headers: { "content-type": "application/json" }, body });
    const m = Math.round(Number(((await res.json()) as { result: { gasLimit: string } }).result.gasLimit) / 1e6);
    if (!(m > 0)) throw new Error("no gas limit in block");
    return m;
  });

  const [c, b, k, g] = await Promise.all([clients, bugs, calls, gas, blog, ...advisories, ...compilers]).then((r) => [r[0], r[1], r[2], r[3]] as const);
  return {
    data: { signals: mergeSignals(previous.signals, fresh), clients: c.filter((x): x is ClientState => !!x), solidityBugs: b, calls: k, gasLimitM: g },
    failed,
  };
}
