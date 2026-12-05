import type { Locale } from "@/i18n/locale";

/**
 * The CV PDFs, one per language, served from `public/`. They are build
 * output: the source is in `cv/` (content files, template, styles) and
 * `npm run cv:build` regenerates both — see cv/README.md.
 *
 * The CV's earlier URLs (/Le-Ngoc-Ha-Senior-Frontend-Developer.pdf, then the
 * /Le-Ngoc-Ha-Fullstack-Developer(-EN).pdf pair) went out in job applications;
 * next.config.ts redirects each to the file here in the same language. Rename
 * these and those redirects have to follow — add the old names, do not chain.
 */
export const CV_PDF: Record<Locale, { href: string; filename: string }> = {
  vi: {
    href: "/Le-Ngoc-Ha-Senior-Frontend-Engineer.pdf",
    filename: "Le-Ngoc-Ha-Senior-Frontend-Engineer.pdf",
  },
  en: {
    href: "/Le-Ngoc-Ha-Senior-Frontend-Engineer-EN.pdf",
    filename: "Le-Ngoc-Ha-Senior-Frontend-Engineer-EN.pdf",
  },
};
