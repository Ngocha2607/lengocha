import type { Metadata } from "next";
import { Inspiration, Inter } from "next/font/google";
import localFont from "next/font/local";
import "../globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import { EN_META } from "@/i18n/en";
import { HTML_LANG, OG_LOCALE, type Locale } from "@/i18n/locale";
import { DEFAULT_OG_CARD, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import { ASSET_ROOT } from "@/types/portos";

/**
 * The `<html>` document both root layouts share — app/(vi)/layout.tsx and
 * app/en/layout.tsx. There are two root layouts because `<html lang>` has to
 * be right in the SERVER HTML (search engines and screen readers read it
 * there), and a root layout is the only thing that renders `<html>`. Moving
 * between the two is a full page load, which is what the VI | EN switch does
 * anyway.
 *
 * In a private `_shared` folder, so nothing here becomes a route.
 */

/**
 * Inter — every word on the site but the signature: body copy, labels, the
 * menu bar, window titles, display headings and the pre-loader.
 *
 * It replaced six self-hosted SF Pro faces (2026-12-05), for two reasons:
 *   - Weight. The three SF Pro Text files were 1.1–1.2MB each and the three
 *     Display ones ~100KB: 3.75MB of fonts, all preloaded on every page, about
 *     13x the page's JavaScript. On a throttled phone they were still
 *     downloading at 21s and held the JS back to ~6s.
 *   - Licence. Apple licenses SF Pro for mock-ups of interfaces on its own
 *     platforms, not for embedding on a public website.
 *
 * One variable file per subset covers every weight the site uses (200 for the
 * pre-loader kicker, 400, 500, 600, 700).
 *
 * The `opsz` axis is what stands in for the old Display/Text pair: with the
 * browser's automatic optical sizing, text from ~20px up takes Inter's
 * tighter display cut. Without it the 116px "Portfolio" and every heading ran
 * visibly wider than SF Pro Display; with it they land within a few pixels.
 * It costs 81KB across the three files, which buys back the original look.
 *
 * Vietnamese needs THREE subsets, measured: `vietnamese` holds the stacked
 * diacritics (ệ, ọ, ữ…), but ă, đ, ơ, ư are also in `latin-ext`, and Google's
 * CSS declares latin-ext after vietnamese, so the browser takes those from
 * latin-ext. Left out of `subsets` it still downloaded on every Vietnamese
 * page, just late and unpreloaded, so those four letters swapped in after the
 * rest of the text.
 *
 * Preloaded, with opsz: latin 73KB + vietnamese 15KB + latin-ext 134KB.
 */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext", "vietnamese"],
  axes: ["opsz"],
  display: "swap",
});

/**
 * Inter's own arrows, which none of Google's subsets carry: without this, → and
 * ↗ fell through to the fallback chain, and on Windows that is Arial's long
 * arrow and Segoe UI's — off-style in "15.2s → 6.1s" and the 26px "AWS → CMC"
 * card cover. The file is a 3.4KB subset of the same Inter (wght and opsz
 * axes) holding exactly U+2190–2193 and U+2197, fetched from the Google Fonts
 * API with `text=←↑→↓↗`; Inter is OFL, licence in src/fonts/OFL.txt. Add an
 * arrow the site starts using to the `text=` list and the range below.
 *
 * It sits FIRST in the font stack (globals.css), and the unicode-range is what
 * makes that safe: for every other character the browser skips this face
 * without downloading it. `adjustFontFallback: false` matters for the same
 * reason — the generated fallback face would carry no unicode-range and so
 * would catch every character ahead of Inter.
 */
const interArrows = localFont({
  src: "../../fonts/inter-arrows.woff2",
  variable: "--font-inter-arrows",
  weight: "100 900",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+2190-2193, U+2197" }],
});

/** Inspiration — the handwritten "Hà" signature inside the About window. */
const inspiration = Inspiration({
  variable: "--font-signature",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});


/** The home page's meta description in each language. */
export function siteDescription(locale: Locale): string {
  return locale === "en" ? EN_META.siteDescription : SITE_DESCRIPTION;
}

/**
 * Site-wide defaults. Every route sets its own title, description, canonical
 * and social cards through `pageMetadata` (lib/seo.ts); this is what a page
 * that sets nothing — the 404 — falls back to.
 *
 * No `openGraph.url` here on purpose. It used to be the home URL, which every
 * page that did not override it then advertised as its own address.
 *
 * `favicon.svg` replaces the template's `favicon.png`: an SVG favicon scales to
 * every tab size from one file, and Safari falls back to `apple-touch-icon.png`
 * anyway. The old PNG has since been deleted.
 *
 * `src/app/favicon.ico` had to go too, and that one is easy to miss: in the App
 * Router, file convention beats configuration, so while it existed Next.js
 * emitted `<link rel="icon" href="/favicon.ico">` and ignored the value below
 * entirely. `/favicon.ico` now 404s, which is harmless — browsers follow the tag.
 */
export function siteMetadata(locale: Locale): Metadata {
  const description = siteDescription(locale);
  return {
    metadataBase: new URL(SITE_URL),
    title: SITE_TITLE,
    description,
    alternates: {
      // Advertises the Writing feed; readers auto-discover it.
      types: { "application/rss+xml": "/feed.xml" },
    },
    icons: {
      icon: `${ASSET_ROOT}/seo/favicon.svg`,
      apple: `${ASSET_ROOT}/seo/apple-touch-icon.png`,
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      title: SITE_TITLE,
      description,
      images: [DEFAULT_OG_CARD],
    },
    twitter: {
      card: "summary_large_image",
      title: SITE_TITLE,
      description,
      images: [DEFAULT_OG_CARD],
    },
    robots: { "max-image-preview": "large" },
  };
}

export function SiteDocument({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    // The page's language, in the server HTML: Vietnamese for every page
    // outside /en (the JSON-LD and the RSS feed say so too), English under it.
    // Search engines and screen readers both pick their language from this.
    <html
      lang={HTML_LANG[locale]}
      className={`${inter.variable} ${interArrows.variable} ${inspiration.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {children}
        <Analytics />
        {/* Cloudflare, Umami and GA4, each only when configured — see lib/analytics.ts. */}
        <AnalyticsScripts />
        <SpeedInsights />
      </body>
    </html>
  );
}
