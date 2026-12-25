import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import type { ReactNode } from "react";
import { CommandPalette } from "@/components/ui/command-palette";
import { Freshness } from "@/components/ui/freshness";
import { NavLinks } from "@/components/ui/nav-links";
import { PageViews } from "@/components/ui/page-views";
import { THEME_SCRIPT, ThemeToggle } from "@/components/ui/theme-toggle";
import { getSiteData } from "@/lib/data";
import "./globals.css";

// Fonts live in the repo (SIL OFL, from Fontsource) so a build never depends on Google Fonts, whose
// responses next/font/google cannot always parse. next/font still emits size-adjusted fallbacks, so
// font swap causes no layout shift. The *-ext files cover names like "Holešky" and load on demand.
const barlow = localFont({
  src: [
    { path: "./fonts/barlow-latin-400.woff2", weight: "400" },
    { path: "./fonts/barlow-latin-500.woff2", weight: "500" },
    { path: "./fonts/barlow-latin-600.woff2", weight: "600" },
    { path: "./fonts/barlow-latin-700.woff2", weight: "700" },
  ],
  variable: "--font-barlow",
  display: "swap",
});
const barlowCond = localFont({
  src: [
    { path: "./fonts/barlow-condensed-latin-600.woff2", weight: "600" },
    { path: "./fonts/barlow-condensed-latin-700.woff2", weight: "700" },
  ],
  variable: "--font-barlow-cond",
  display: "swap",
});
const mono = localFont({ src: "./fonts/jetbrains-mono-latin.woff2", weight: "100 800", variable: "--font-jetbrains", display: "swap", preload: false });
const barlowExt = localFont({
  src: [
    { path: "./fonts/barlow-latin-ext-400.woff2", weight: "400" },
    { path: "./fonts/barlow-latin-ext-500.woff2", weight: "500" },
    { path: "./fonts/barlow-latin-ext-600.woff2", weight: "600" },
    { path: "./fonts/barlow-latin-ext-700.woff2", weight: "700" },
  ],
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF" }],
  variable: "--font-barlow-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});
const barlowCondExt = localFont({
  src: [
    { path: "./fonts/barlow-condensed-latin-ext-600.woff2", weight: "600" },
    { path: "./fonts/barlow-condensed-latin-ext-700.woff2", weight: "700" },
  ],
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF" }],
  variable: "--font-barlow-cond-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "https://eip-radar.vercel.app"),
  twitter: { card: "summary_large_image" },
  title: { default: "EIP Radar: what changed in Ethereum this week", template: "%s | EIP Radar" },
  description:
    "What changed in Ethereum's core protocol this week, why it matters, and who needs to act. Every change is dated and linked to its source.",
  alternates: { types: { "application/rss+xml": "/feed.xml" } },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#071233" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { snapshot, checkedAt, mode, error } = await getSiteData();
  const fresh = { commitSha: snapshot.source.commitSha, checkedAt, mode, error };
  return (
    <html lang="en" suppressHydrationWarning className={[barlow, barlowCond, mono, barlowExt, barlowCondExt].map((f) => f.variable).join(" ")}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <header className="border-b border-line bg-bg">
          <div className="wrap flex flex-wrap items-center gap-x-8 gap-y-1 py-3">
            <Link href="/" className="display text-[28px] no-underline">
              EIP Radar
            </Link>
            <NavLinks />
            <div className="ml-auto flex items-center gap-2">
              <CommandPalette />
              <ThemeToggle />
            </div>
          </div>
          <Freshness initial={fresh} variant="alert" />
        </header>
        <main id="main">{children}</main>
        <footer className="mt-20 border-t border-line">
          <div className="wrap flex flex-wrap items-baseline gap-x-8 gap-y-3 py-8 text-[15px] text-muted">
            <Freshness initial={fresh} />
            <Link href="/about">How this works</Link>
            <a href="/feed.xml">RSS feed</a>
            <a href="/api/changes">JSON</a>
            <a href="https://github.com/xuanbachmai/eip-radar">Source code</a>
          </div>
        </footer>
        {/* The script only exists on Vercel; elsewhere it would be a failed request. */}
        {process.env.VERCEL ? <PageViews /> : null}
      </body>
    </html>
  );
}
