// Loads content/briefs/<monday>.json. Drafts are visible everywhere except the production site, so an
// unreviewed explanation can be checked in a preview but never published by accident.

import "server-only";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { cache } from "react";
import { checkBrief, type Brief, type BriefItem } from "./brief-types";

const showDrafts = process.env.VERCEL_ENV !== "production";

export const getBriefs = cache(async (): Promise<Brief[]> => {
  const dir = join(process.cwd(), "content", "briefs");
  const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith(".json"));
  const all = await Promise.all(files.map(async (f) => JSON.parse(await readFile(join(dir, f), "utf8")) as Brief));
  return all
    .filter((b) => checkBrief(b).length === 0 && (showDrafts || b.status === "approved"))
    .sort((a, b) => b.week.localeCompare(a.week));
});

/** Every explanation written for one EIP or upgrade, newest first. */
export async function briefItemsFor(about: number | string): Promise<{ brief: Brief; item: BriefItem }[]> {
  return (await getBriefs()).flatMap((brief) => brief.items.filter((i) => i.eip === about || i.upgrade === about).map((item) => ({ brief, item })));
}
