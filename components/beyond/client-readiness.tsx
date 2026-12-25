import type { Deadline } from "@/config/watch";
import { fmtDate, fmtDateTimeUtc } from "@/lib/format";
import type { ClientState } from "@/lib/signals";

const ver = (v: string) => v.replace(/^v(?=\d)/, "");

/** Which client versions are confirmed for each deadline, judged only by their own release notes. */
export function ClientReadiness({ clients, deadlines }: { clients: ClientState[]; deadlines: Deadline[] }) {
  return (
    <div data-testid="readiness">
      {(["consensus", "execution"] as const).map((layer) => {
        const cols = deadlines.filter((d) => d.layers.includes(layer));
        const list = clients.filter((c) => c.layer === layer);
        if (!list.length) return null;
        return (
          <div key={layer} className="mt-6 first:mt-0">
            <table className="w-full table-fixed text-left text-[15px] sm:text-[17px]">
              <caption className="pb-2 text-left text-xl font-semibold">{layer === "consensus" ? "Consensus clients" : "Execution clients"}</caption>
              <thead>
                <tr className="border-b-2 border-fg align-bottom">
                  <th scope="col" className="label w-[31%] pr-3 sm:w-[28%] sm:pr-4 pb-1.5">
                    Latest stable version
                  </th>
                  {cols.map((d) => (
                    <th key={d.id} scope="col" className="pr-3 pb-1.5 sm:pr-4 font-semibold">
                      {d.label}
                      <span className="block font-normal text-muted">{fmtDateTimeUtc(d.timestamp)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.name} className="border-b border-line align-top">
                    <th scope="row" className="py-2.5 pr-3 sm:pr-4 font-semibold">
                      {c.name}{" "}
                      <a href={c.url} className="num font-normal">
                        {ver(c.version)}
                      </a>
                      <span className="block font-normal text-muted">{fmtDate(c.at)}</span>
                    </th>
                    {cols.map((d) => {
                      const ok = c.confirmed[d.id];
                      return (
                        <td key={d.id} className="py-2.5 pr-3 sm:pr-4">
                          {ok ? (
                            <a href={ok.url} className="num font-semibold">
                              Use {ver(ok.version)} or later
                            </a>
                          ) : (
                            <span className="text-muted">Not confirmed yet</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
      <p className="mt-3 max-w-[72ch] text-muted">
        &ldquo;Not confirmed yet&rdquo; means no stable release from that team names the date in its notes. Read your client&apos;s own notes before you update.
      </p>
    </div>
  );
}
