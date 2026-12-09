import { EN_META } from "@/i18n/en";
import { localizedPath, type Locale } from "@/i18n/locale";
import type { SectionPageId } from "@/i18n/types";
import type { PortosAppId } from "@/types/portos";

/**
 * Every window that is also a page, and the URL it lives at.
 *
 * Before this existed the windows had no URLs at all: the desktop icons were
 * buttons, so a crawler that does not run JavaScript found two links on the
 * home page (LinkedIn and GitHub) and nothing behind them. Each entry here is
 * now a real route that boots the desktop with that window open and its
 * content in the server HTML, and every icon that opens the window is an
 * `<a href>` to it.
 *
 * Shared by the server (routes, metadata, sitemap) and the client (icon hrefs,
 * keeping the address bar in step with the front window), so it imports
 * nothing either side cannot.
 *
 * The Recycle Bin is deliberately absent: it holds the template's leftover
 * stock images, which are nobody's content and nothing to index.
 */
export const SECTION_PATHS = {
  about: "/about",
  experience: "/experience",
  projects: "/projects",
  writing: "/writing",
  contact: "/contact",
  resume: "/resume",
  decisions: "/decisions",
  gallery: "/gallery",
} as const satisfies Partial<Record<PortosAppId, string>>;

export type SectionApp = keyof typeof SECTION_PATHS;

export function isSectionApp(app: PortosAppId): app is SectionApp {
  return app in SECTION_PATHS;
}

/** A page with its own content date: home, or one of the windows above. */
export type ContentPage = "home" | SectionApp;

/**
 * When each page's CONTENT last changed: the sitemap's `<lastmod>` for that
 * page in both languages. IndexNow resubmits a page when its lastmod moves (see
 * scripts/indexnow.mjs), and Google reads it to decide what to recrawl, so it
 * has to mean "the copy changed", not "the site was deployed".
 *
 * BUMP THE ENTRY WHEN YOU CHANGE THAT PAGE'S COPY, in either language, its meta
 * description included: set it to the time of the change, e.g. the output of
 * `new Date().toISOString()`. Layout, styling and code-only changes are not
 * content and leave it alone.
 *
 * Derived values, so not listed: home's lastmod is the newest of ALL these
 * entries (its own intro and every window), and the Writing list's is the newer
 * of its entry here and the newest post. Articles carry their Notion dates.
 *
 * Seeded on 2026-11-30 from git history, as the latest commit that changed each
 * page's copy. The Resume window shows the CV, so its date follows cv/content.*.json.
 */
export const PAGE_UPDATED_AT = {
  home: "2026-12-05T10:08:37+07:00", // Senior Frontend Engineer headline; intro widget facts + Resume link
  about: "2026-12-05T10:08:37+07:00", // Senior Frontend Engineer headline; 5+ years
  experience: "2026-12-05T10:08:37+07:00", // Lighthouse 29 → 65; meta description
  projects: "2026-12-05T13:39:08+07:00", // Payoo POS and AWS -> CMC Cloud cards; LMS card results
  writing: "2026-11-27T16:00:33+07:00", // 2889d5f: English card for the AWS article
  contact: "2026-12-09T21:30:06+07:00", // Portfolio link and mail subject on lengocha.is-a.dev
  resume: "2026-12-09T21:30:06+07:00", // the CV prints and QR-codes lengocha.is-a.dev
  decisions: "2026-12-05T13:39:08+07:00", // two cloud-migration decisions; write-up links
  gallery: "2026-11-27T12:29:45+07:00", // 78ae9f0: the English page was added
} as const satisfies Record<ContentPage, string>;

/**
 * PAGE_UPDATED_AT[page] as a Date, or undefined (the page goes out with no
 * lastmod) if the entry is not a valid date, so a typo cannot break the sitemap.
 */
export function pageUpdatedAt(page: ContentPage): Date | undefined {
  const date = new Date(PAGE_UPDATED_AT[page]);
  if (!Number.isNaN(date.getTime())) return date;
  console.error(`PAGE_UPDATED_AT.${page} is not a valid date: "${PAGE_UPDATED_AT[page]}"`);
  return undefined;
}

/**
 * The URL a window lives at in the given language (`/about`, `/en/about`), or
 * null for a window that has none.
 */
export function pathForApp(app: PortosAppId, locale: Locale = "vi"): string | null {
  return isSectionApp(app) ? localizedPath(SECTION_PATHS[app], locale) : null;
}

/**
 * Search copy for the window routes served by `app/[section]`. Writing has
 * its own route (it reads Notion), so it is not in this list.
 *
 * Every description here is Vietnamese, like the content, and at most 160
 * characters. Each one only restates what that window already says — no claim
 * here that the window itself does not make. The English descriptions are in
 * src/i18n/en.ts (`EN_META.sections`); `sectionDescription` picks one.
 */
export const SECTION_PAGES = {
  // About and Experience restate the copy of those two windows
  // (AboutWindow's intro, ExperienceWindow's SAPP highlights); change together.
  about: {
    title: "About",
    description:
      "Lê Ngọc Hà, Senior Frontend Engineer, Frontend Tech Lead tại SAPP Academy: hơn 5 năm làm web EdTech, TravelTech với React, Next.js, NestJS, Spring Boot, cloud.",
  },
  experience: {
    title: "Experience",
    description:
      "Kinh nghiệm của Lê Ngọc Hà: Frontend Tech Lead tại SAPP Academy (Payoo POS trên NestJS, chuyển AWS sang CMC Cloud), Tweet World Travel, Minastik.",
  },
  projects: {
    title: "Projects",
    description:
      "Dự án của Lê Ngọc Hà: Payoo POS, chuyển AWS sang CMC Cloud, LMS và hệ vận hành SAPP Academy; nền tảng quản trị, website B2B, newsletter Tweet World Travel.",
  },
  contact: {
    title: "Contact",
    description:
      "Liên hệ Lê Ngọc Hà qua email, GitHub hoặc LinkedIn. Sẵn sàng làm việc remote, hiện ở Hà Nội, Việt Nam (UTC+7).",
  },
  resume: {
    title: "Resume",
    description:
      "CV của Lê Ngọc Hà: xem trực tiếp trong trình duyệt hoặc tải bản PDF.",
  },
  decisions: {
    title: "Leadership & Technical Decisions",
    description:
      "Cách Lê Ngọc Hà dẫn dắt team và ra quyết định kỹ thuật: dẫn dắt bằng số liệu, chuẩn kỹ thuật, mentoring, monorepo, editor Tiptap và chuyển khỏi AWS.",
  },
  gallery: {
    title: "Gallery",
    description:
      "Ảnh chụp màn hình sáu dự án của Lê Ngọc Hà: LMS Platform, Operations, Subscriber Platform, Website B2B, Newsletter System và EVN Hà Nội.",
  },
} as const satisfies Record<Exclude<SectionApp, "writing">, { title: string; description: string }>;

export type SectionPageApp = keyof typeof SECTION_PAGES;

// The English copy is keyed by the same windows; this fails to compile if the
// two lists ever drift apart.
const SAME_PAGES: [SectionPageApp, SectionPageId] extends [SectionPageId, SectionPageApp] ? true : never = true;
void SAME_PAGES;

/** A window page's meta description in the given language. */
export function sectionDescription(app: SectionPageApp, locale: Locale): string {
  return locale === "en" ? EN_META.sections[app] : SECTION_PAGES[app].description;
}

/** Route param -> app, for `app/[section]`. Null for anything that is not a section page. */
export function sectionPageFromParam(param: string): SectionPageApp | null {
  return param in SECTION_PAGES ? (param as SectionPageApp) : null;
}
