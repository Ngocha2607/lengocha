import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // output: "standalone",

  experimental: {
    /**
     * The site has two root layouts — app/(vi) and app/en, so that `<html
     * lang>` is right for each language — and therefore no single layout to
     * build the 404 for an unmatched URL from. This makes Next use
     * app/global-not-found.tsx for those instead of a bare default page.
     */
    globalNotFound: true,
  },

  env: {
    /**
     * Vercel's environment ("production", "preview", or unset locally),
     * stamped in so CLIENT code can read it — the About window uses it to keep
     * sample testimonials off the production site (src/data/testimonials.ts).
     */
    SITE_VERCEL_ENV: process.env.VERCEL_ENV ?? "",
  },

  /**
   * Every URL the CV has had went out in job applications:
   * /Le-Ngoc-Ha-Senior-Frontend-Developer.pdf first, then the
   * /Le-Ngoc-Ha-Fullstack-Developer(-EN).pdf pair from 2026-11-27. Each now
   * points straight at the current file in the same language (built from cv/,
   * paths in src/lib/cv.ts) — one hop, never a chain. Permanent, so a reader
   * who follows an old link lands on the current CV, not a 404.
   */
  async redirects() {
    return [
      /**
       * The site moved from lengocha.vercel.app to lengocha.is-a.dev on
       * 2026-12-09 (SITE_URL in src/lib/site.ts). The old host still reaches
       * this deployment, so it is sent across path for path — first, so it
       * applies to everything below as well. An old CV link on the old host
       * therefore takes two hops (host, then filename); both are permanent.
       *
       * Matched on the exact host, so preview deployments
       * (lengocha-git-….vercel.app) and localhost are untouched.
       */
      {
        source: "/:path*",
        has: [{ type: "host", value: "lengocha.vercel.app" }],
        destination: "https://lengocha.is-a.dev/:path*",
        permanent: true,
      },
      {
        source: "/Le-Ngoc-Ha-Senior-Frontend-Developer.pdf",
        destination: "/Le-Ngoc-Ha-Senior-Frontend-Engineer.pdf",
        permanent: true,
      },
      {
        source: "/Le-Ngoc-Ha-Fullstack-Developer.pdf",
        destination: "/Le-Ngoc-Ha-Senior-Frontend-Engineer.pdf",
        permanent: true,
      },
      {
        source: "/Le-Ngoc-Ha-Fullstack-Developer-EN.pdf",
        destination: "/Le-Ngoc-Ha-Senior-Frontend-Engineer-EN.pdf",
        permanent: true,
      },
      /**
       * An article has one URL, the Vietnamese /writing/<slug>, and nothing on
       * the site links to an English twin. But /en/writing exists, so
       * /en/writing/<slug> is the URL a reader of the English site guesses
       * or edits their way to, and it used to 404. Sends them to the article.
       * `:slug` matches one segment, so /en/writing itself is untouched.
       */
      {
        source: "/en/writing/:slug",
        destination: "/writing/:slug",
        permanent: true,
      },
      /**
       * Every static asset moved from the template's generated prefix to
       * /assets (see PORTOS_ASSETS in src/types/portos.ts). The old URLs are
       * still out there: scrapers' cached og:image, image search, the old
       * favicon in bookmarks. One hop to the same file at its new path.
       */
      {
        source: "/sites/portos-framer-website-67488b6b/root-8a5edab2/:path*",
        destination: "/assets/:path*",
        permanent: true,
      },
    ];
  },

  images: {
    /**
     * Next 16 narrowed `images.qualities` from "anything" to `[75]`, and a
     * `quality` prop outside the list is COERCED to the nearest allowed value
     * rather than rejected. Nothing warns: the build stays green and the image
     * is silently served at 75.
     *
     * 90 is here for the pre-loader wallpaper, which is dark and smooth enough
     * that 75 bands visibly. See `BG_QUALITY` in PreLoader.tsx.
     */
    qualities: [75, 90],

    /**
     * The ONLY remote image host this site is allowed to use, and it exists for
     * exactly one reason: the Writing window reads its posts live from Notion,
     * and their cover images live in the owner's Vercel Blob store.
     *
     * Everything else on this site is same-origin by design — verified by
     * sweeping every window and counting 0 foreign requests. Writing is the
     * deliberate exception, because live content is the point of it.
     *
     * These are public blob URLs, not Notion's signed `file` URLs, so they do
     * not expire. Adding a host here is what makes `next/image` accept them at
     * all; without it the component throws rather than rendering.
     */
    remotePatterns: [
      {
        protocol: "https",
        hostname: "qgat4v5hrepgvc3n.public.blob.vercel-storage.com",
        pathname: "/writings/**",
      },
    ],
  },
};

export default nextConfig;
