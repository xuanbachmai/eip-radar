// Share cards (1200×630), rendered by next/og: the departure sheet with one headline.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

export const OG_SIZE = { width: 1200, height: 630 };

const TRACK_HEX: Record<string, string> = {
  merge: "#2a78d6",
  surge: "#eb6834",
  scourge: "#1baf7a",
  verge: "#eda100",
  purge: "#e87ba4",
  splurge: "#008300",
  legacy: "#a3a39c",
};
export const trackHex = (t: string) => TRACK_HEX[t] ?? "#a3a39c";

export async function ogImage({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  const font = await readFile(join(process.cwd(), "app/fonts/barlow-condensed-latin-700.woff"));
  const size = title.length > 60 ? 92 : title.length > 28 ? 112 : 148;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#ffcb05", color: "#0a1a44", padding: "52px 64px", fontFamily: "Barlow Condensed" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 40 }}>
          <div style={{ display: "flex" }}>EIP Radar</div>
          <div style={{ display: "flex" }}>{kicker}</div>
        </div>
        <div style={{ display: "flex", marginTop: 40, fontSize: size, lineHeight: 0.98, maxWidth: 1060 }}>{title.length > 96 ? `${title.slice(0, 94)}…` : title}</div>
        <div style={{ display: "flex", flex: 1 }} />
        {children}
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: "Barlow Condensed", data: font, weight: 700 }] },
  );
}

export function OgNote({ children, bar }: { children: string; bar?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", fontSize: 40 }}>
      {bar ? <div style={{ display: "flex", width: 72, height: 18, marginRight: 22, background: bar, border: "3px solid #0a1a44" }} /> : null}
      {children}
    </div>
  );
}
