import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import type { ReactNode } from "react";
import { CommandPalette } from "@/components/ui/command-palette";
import { Freshness } from "@/components/ui/freshness";
import { NavLinks } from "@/components/ui/nav-links";
import { THEME_SCRIPT, ThemeToggle } from "@/components/ui/theme-toggle";
import { getSiteData } from "@/lib/data";
import "./globals.css";

// Fonts live in the repo (SIL OFL, from Fontsource) so a build never depends on Google Fonts, whose
// responses next/font/google cannot always parse. next/font still emits size-adjusted fallbacks, so
// font swap causes no layout shift. The *-ext files cover names like "Holešky" and load on demand.
const archivo = localFont({
  src: "./fonts/archivo-latin.woff2",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  variable: "--font-archivo",
  display: "swap",
});
const plex = localFont({ src: "./fonts/ibm-plex-sans-latin.woff2", weight: "100 700", variable: "--font-plex", display: "swap" });
const mono = localFont({ src: "./fonts/jetbrains-mono-latin.woff2", weight: "100 800", variable: "--font-jetbrains", display: "swap" });
const plexExt = localFont({
  src: "./fonts/ibm-plex-sans-latin-ext.woff2",
  weight: "100 700",
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF" }],
  variable: "--font-plex-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});
const monoExt = localFont({
  src: "./fonts/jetbrains-mono-latin-ext.woff2",
  weight: "100 800",
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF" }],
  variable: "--font-jetbrains-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "https://eip-radar.vercel.app"),
  twitter: { card: "summary_large_image" },
  title: { default: "EIP Radar — the Ethereum Core roadmap, tracked", template: "%s · EIP Radar" },
  description:
    "Every Core Ethereum Improvement Proposal, synced from ethereum/EIPs every 6 hours: what ships next, what is moving, and what died.",
  alternates: { types: { "application/rss+xml": "/feed.xml" } },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f6f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1014" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { snapshot, checkedAt, mode, error } = await getSiteData();
  return (
    <html lang="en" suppressHydrationWarning className={`${archivo.variable} ${plex.variable} ${mono.variable} ${plexExt.variable} ${monoExt.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="display flex items-center gap-2 text-lg font-extrabold no-underline">
              <RadarMark />
              EIP Radar
            </Link>
            <NavLinks />
            <div className="ml-auto flex items-center gap-2">
              <CommandPalette />
              <ThemeToggle />
            </div>
          </div>
          <div className="mx-auto max-w-[1200px] px-4 pb-2.5">
            <Freshness initial={{ commitSha: snapshot.source.commitSha, checkedAt, mode, error }} />
          </div>
        </header>
        <main id="main" className="mx-auto max-w-[1200px] px-4 py-8">
          {children}
        </main>
        <footer className="mt-16 border-t border-line">
          <div className="mx-auto flex max-w-[1200px] flex-wrap gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted">
            <span>Data: ethereum/EIPs (CC0). Core EIPs only.</span>
            <Link href="/about">Method &amp; caveats</Link>
            <a href="/feed.xml">RSS</a>
            <a href="/api/changes">JSON</a>
          </div>
        </footer>
      </body>
    </html>
  );
}

function RadarMark() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden>
      <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="10" cy="10" r="4.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      <path d="M10 10 L17 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="14" cy="13" r="1.6" fill="var(--track-surge)" />
    </svg>
  );
}
