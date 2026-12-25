import type { Metadata } from "next";
import { ClientReadiness } from "@/components/beyond/client-readiness";
import { SignalList } from "@/components/beyond/signal-list";
import { PageHeader, Section } from "@/components/ui/stat";
import { DEADLINES } from "@/config/watch";
import { fmtDate } from "@/lib/format";
import { getSignals } from "@/lib/signals-data";

export const revalidate = 21600;
export const metadata: Metadata = {
  title: "Beyond EIPs",
  description: "Client releases, security warnings, compiler bugs and official announcements that affect Ethereum without a core EIP.",
};

const DAY = 86_400_000;

export default async function BeyondPage() {
  const now = Date.now();
  const s = await getSignals();
  const deadlines = DEADLINES.filter((d) => d.timestamp * 1000 > now - 14 * DAY);
  const warnings = s.signals.filter((x) => x.kind === "security" && x.source === "Ethereum Foundation");
  const advisories = s.signals.filter((x) => x.kind === "security" && x.source !== "Ethereum Foundation" && x.severity !== "low" && now - Date.parse(x.at) < 90 * DAY);
  const compilers = s.signals.filter((x) => x.kind === "compiler");
  const posts = s.signals.filter((x) => x.kind === "announcement");
  const bugs = s.solidityBugs.filter((b) => /medium|high/.test(b.severity));
  const today = new Date(now).toISOString().slice(0, 10);
  const calls = s.calls.filter((c) => c.date >= today);

  return (
    <>
      <PageHeader title="Beyond EIPs">
        Not everything that changes Ethereum is an EIP. This page follows the software, security warnings and decisions that can affect your node, your
        contracts or your funds.
      </PageHeader>
      <div className="wrap [&>section:first-child]:mt-10">
        {deadlines.length ? (
          <Section id="clients" title="Is your node software ready?">
            <ClientReadiness clients={s.clients} deadlines={deadlines} />
          </Section>
        ) : null}

        <Section id="security" title="Security warnings">
          {warnings.length ? <SignalList signals={warnings} /> : <p>No Ethereum Foundation warnings since {fmtDate("2026-07-01")}.</p>}
          {advisories.length ? (
            <>
              <h3 className="mt-8 text-xl font-semibold">Published by software teams</h3>
              <p className="text-muted">From the last 90 days, rated medium or higher. Mostly for people who run nodes. Each links to the versions that are affected.</p>
              <SignalList signals={advisories} />
            </>
          ) : null}
        </Section>

        <Section id="compilers" title="Contract compilers">
          <SignalList signals={compilers} />
          {bugs.length ? (
            <>
              <h3 className="mt-8 text-xl font-semibold">Solidity bugs that can produce wrong code</h3>
              <p className="max-w-[72ch] text-muted">From the Solidity team&apos;s own list, rated medium or higher. Most need an unusual pattern to trigger.</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left">
                  <thead>
                    <tr className="border-b-2 border-fg">
                      <th scope="col" className="label w-36 pr-4 pb-1.5">
                        Rated
                      </th>
                      <th scope="col" className="label w-44 pr-4 pb-1.5">
                        Versions affected
                      </th>
                      <th scope="col" className="label pb-1.5">
                        What goes wrong
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {bugs.map((b) => (
                      <tr key={b.id + b.name} className="border-b border-line align-top">
                        <td className="py-2.5 pr-4 font-semibold first-letter:uppercase">{b.severity.replace("/", " to ")}</td>
                        <td className="num py-2.5 pr-4">
                          {b.introduced ? `From ${b.introduced}` : "Early versions"}
                          <span className="block text-muted">{b.fixed ? `Fixed in ${b.fixed}` : "Not fixed yet"}</span>
                        </td>
                        <td className="py-2.5">{b.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3">
                <a href="https://docs.soliditylang.org/en/latest/bugs.html">Full list from the Solidity team</a>
              </p>
            </>
          ) : null}
        </Section>

        <Section id="announcements" title="Posts from the Ethereum Foundation">
          <SignalList signals={posts} />
        </Section>

        <Section id="calls" title="Where the next decisions are made">
          {calls.length ? (
            <ul className="border-t-2 border-fg">
              {calls.map((c) => (
                <li key={c.url} className="grid grid-cols-1 gap-x-6 border-b border-line py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
                  <span className="num text-muted">{fmtDate(c.date)}</span>
                  <a href={c.url}>{c.title}</a>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              No call is scheduled on <a href="https://github.com/ethereum/pm/issues">the public agenda</a> right now.
            </p>
          )}
          {s.gasLimitM ? (
            <p className="mt-8 max-w-[72ch]">
              Validators also change Ethereum without a call or an EIP, by voting on how much each block can hold. <strong className="font-semibold">Today&apos;s limit is {s.gasLimitM} million gas per block.</strong>
            </p>
          ) : null}
        </Section>
      </div>
    </>
  );
}
