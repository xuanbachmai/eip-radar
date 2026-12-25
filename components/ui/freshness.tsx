"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { freshnessLevel, relativeTime } from "@/lib/format";

export interface FreshnessInfo {
  commitSha: string;
  checkedAt: string;
  mode: "live" | "committed";
  error?: string;
}

/**
 * `line` is the quiet status in the footer. `alert` sits under the header and only appears when the
 * data is old, because a stale page must say so before anything else.
 */
export function Freshness({ initial, variant = "line" }: { initial: FreshnessInfo; variant?: "line" | "alert" }) {
  const router = useRouter();
  const [info, setInfo] = useState(initial);
  const [now, setNow] = useState<number | null>(null);
  const [state, setState] = useState<"idle" | "checking" | "failed">("idle");

  useEffect(() => setInfo(initial), [initial]);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const checked = Date.parse(info.checkedAt);
  // Before hydration render against the check time itself so server and client HTML agree.
  const level = freshnessLevel(checked, now ?? checked);

  async function check() {
    setState("checking");
    try {
      const res = await fetch("/api/refresh?force=1", { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
      setInfo((await res.json()) as FreshnessInfo);
      setState("idle");
      setNow(Date.now());
      router.refresh();
    } catch {
      setState("failed");
    }
  }

  const when = now ? relativeTime(checked, now) : `${info.checkedAt.slice(0, 16).replace("T", " ")} UTC`;
  if (variant === "alert" && level === "ok") return null;
  const tone = level === "bad" ? "bg-[var(--bad-bg)] text-[var(--bad-fg)]" : "bg-[var(--warn-bg)] text-[var(--warn-fg)]";

  const button = (
    <button type="button" onClick={check} disabled={state === "checking"} className="font-medium underline underline-offset-4 disabled:opacity-60">
      {state === "checking" ? "Checking" : "Check for updates"}
    </button>
  );
  const status = (
    <span role="status" aria-live="polite">
      {state === "failed" ? "Could not reach GitHub. Try again in a few minutes." : ""}
    </span>
  );

  if (variant === "alert") {
    return (
      <div className={tone} data-testid="freshness-alert">
        <div className="wrap flex flex-wrap gap-x-4 py-2 text-[15px]">
          <span>
            Last checked against GitHub {when}
            {info.mode === "committed" ? ", using the saved copy" : ""}. Newer changes may be missing.
          </span>
          {button} {status}
        </div>
      </div>
    );
  }
  return (
    <p data-testid="freshness" title={info.error ? `Live check failed: ${info.error}` : undefined} className="flex flex-wrap gap-x-3">
      <span>
        Synced from <a href="https://github.com/ethereum/EIPs">ethereum/EIPs</a> <time dateTime={info.checkedAt}>{when}</time>, at commit{" "}
        <a href={`https://github.com/ethereum/EIPs/commit/${info.commitSha}`} className="font-mono text-[15px]">
          {info.commitSha.slice(0, 7)}
        </a>
      </span>
      {button} {status}
    </p>
  );
}
