import { ASSET_ROOT, PROFILE_LINKS } from "@/types/portos";

/**
 * The canonical origin, shared by everything that writes absolute URLs:
 * layout metadata, the sitemap, robots.txt, the RSS feed and every JSON-LD
 * block. Overridable so a preview deployment can advertise its own origin.
 * Read at build/request time in server code only — no NEXT_PUBLIC_ value ever
 * needs to reach the browser bundle for this.
 *
 * lengocha.is-a.dev since 2026-12-09, registered through is-a-dev/register
 * (domains/lengocha.json: an A record to Vercel; domains/_vercel.lengocha.json:
 * the TXT that verifies it). It was lengocha.vercel.app before, and that host
 * now 308s here path for path (next.config.ts), so every link already sent
 * out keeps working. If NEXT_PUBLIC_SITE_URL is set in Vercel it wins over
 * this default — it must say the same thing or be unset.
 *
 * Analytics follow this too: they only report on the canonical host
 * (`onCanonicalHost` in lib/analytics.ts).
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://lengocha.is-a.dev";

export const SITE_NAME = "Lê Ngọc Hà";

/**
 * The home page's <title>, H1 and social-card title. "Senior Frontend
 * Engineer" is the owner's headline title as of 2026-12-05, and the About
 * window, the JSON-LD `jobTitle` and the CV PDFs behind the Resume window
 * (built from cv/) use the same headline. "Frontend Tech Lead" remains the
 * real job title at SAPP Academy and is stated alongside it, never replaced
 * by it.
 *
 * It was "Fullstack Developer" from 2026-11-26. That was reversed on purpose:
 * it is not the title the owner holds, the About copy itself says the
 * frontend is the strongest area, and in the Vietnamese salary data the
 * Fullstack label pays no more than Frontend at 5–8 years while dropping the
 * "Senior" signal. The backend and infrastructure work at SAPP (Payoo POS,
 * AWS -> CMC Cloud) stays in the copy as range, not as the headline.
 * Tweet World Travel's "Fullstack Developer" is that job's real title and
 * stays as it is.
 */
export const SITE_TITLE = "Lê Ngọc Hà — Senior Frontend Engineer";

/**
 * The home page's meta description, at most 160 characters — the length search
 * results show before truncating (the old one was 166 and lost its last word).
 * Frontend first, then backend and cloud, then the current role.
 */
export const SITE_DESCRIPTION =
  "Senior Frontend Engineer, Frontend Tech Lead tại SAPP Academy: React, Next.js, TypeScript; backend NestJS và cloud. Khám phá portfolio như một chiếc Mac.";

/**
 * Every page falls back to this 1200x630 card when it has no image of its own:
 * the mountain wallpaper under one window, with the portrait, the name, the
 * headline title, the stack and the domain. All text sits at least 90px from
 * every edge, so the crops LinkedIn and Facebook apply do not cut it.
 *
 * A committed PNG rather than a generated route: the card changes when the
 * headline or the domain does, which is rarely. Every line of text on it is
 * Inter, like the site, set in HTML over the previous card's pixels (the
 * wallpaper, window, portrait and lights are unchanged) and screenshotted at
 * exactly 1200x630; each line was sized and placed so its ink matches the
 * height and position of the line it replaced. Palette-encoded, 146KB.
 *
 * Change the text the same way and give the file a new name, so the
 * scrapers' caches keyed on the old URL do not keep serving the old card.
 * History: `og-lengocha-is-a-dev.png` (2026-12-09, Inter, the is-a.dev
 * domain) replaced `og-senior-frontend.png` (SF Pro, lengocha.vercel.app),
 * which replaced `og-default.png` (the "Fullstack Developer" headline), which
 * replaced `og-image.png`, a screenshot of the template-era desktop.
 */
export const DEFAULT_OG_IMAGE = `${ASSET_ROOT}/seo/og-lengocha-is-a-dev.png`;

/**
 * The same card with the size and alt text the meta tags should carry. Next
 * only emits og:image:width/height when it is given them, and some scrapers
 * (Facebook's first share, notably) will not render a card whose size they
 * have to fetch the image to learn.
 */
export const DEFAULT_OG_CARD = {
  url: DEFAULT_OG_IMAGE,
  width: 1200,
  height: 630,
  alt: "Lê Ngọc Hà, Senior Frontend Engineer: React, Next.js, TypeScript, NestJS, Cloud",
} as const;

/**
 * The home URL in the ONE form every surface uses: canonical, og:url, sitemap
 * and JSON-LD. Without a trailing slash, because that is how Next renders a
 * `canonical: "/"` (it emits the bare origin for the root path unless the
 * whole site opts into `trailingSlash`). Surfaces disagreeing on a slash read
 * as two URLs to a crawler, so everything else follows Next here.
 */
export const HOME_URL = SITE_URL;

/** Absolute URL for a site path. The root maps to HOME_URL. */
export function absoluteUrl(path: string): string {
  return path === "/" ? HOME_URL : `${SITE_URL}${path}`;
}

/** Stable JSON-LD node ids, so pages can point at the same Person and WebSite. */
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/**
 * The Person every page is about, as schema.org: the headline title (see
 * SITE_TITLE), the employer the About and Experience windows name, the
 * portrait, and the two public profiles.
 */
export function personJsonLd() {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: SITE_NAME,
    alternateName: "Le Ngoc Ha",
    jobTitle: "Senior Frontend Engineer",
    worksFor: {
      "@type": "Organization",
      name: "SAPP Academy",
      url: "https://sapp.edu.vn",
    },
    url: HOME_URL,
    image: `${SITE_URL}${ASSET_ROOT}/images/Le_Ngoc_Ha.jpg`,
    sameAs: [PROFILE_LINKS.github, PROFILE_LINKS.linkedin],
  };
}

/** Serialises JSON-LD for a <script> tag; `<` is escaped so content can never close it. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
