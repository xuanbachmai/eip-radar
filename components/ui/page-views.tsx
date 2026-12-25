"use client";

import { Analytics } from "@vercel/analytics/next";

/** Cookieless page counts. Query strings are dropped first: the explorer keeps search text there. */
export function PageViews() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split(/[?#]/)[0]! })} />;
}
