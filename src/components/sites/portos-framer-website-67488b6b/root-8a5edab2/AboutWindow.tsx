"use client";

import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";
import { EN_ABOUT } from "@/i18n/en";
import { useLocale } from "@/i18n/LocaleProvider";
import type { AboutCopy } from "@/i18n/types";
import { PORTOS_ASSETS, type AboutCounter } from "@/types/portos";
import { AboutBulletBlocks, AboutExperience, VI_TIMELINE } from "./AboutDetails";
import { AboutTestimonials } from "./AboutTestimonials";
import { useHydrated } from "./useHydrated";

/**
 * `AboutCounter` carries the settled string only. The live site renders these
 * through Framer's Counter, which rolls the number up from zero on mount, so
 * the animated halves live in this local extension rather than in the shared
 * contract.
 */
interface RollingCounter extends AboutCounter {
  /** The number the roll lands on. */
  target: number;
  /** Travels with the number for the whole roll — `+`, ` Years`, or nothing. */
  suffix: string;
}

/**
 * Two rows of two. Every figure below is taken from Lê Ngọc Hà's CV rather than
 * invented: ~5 years' experience, the 60% page-load reduction on the SAPP LMS
 * (15.2s → 6.1s), 5 juniors mentored (2 at SAPP, 3 at Tweet World Travel), and
 * the 30% productivity gain from the AI workflow. Labels are Vietnamese to match
 * the body copy around them.
 */
const ABOUT_COUNTERS: RollingCounter[] = [
  { label: "• Kinh nghiệm", value: "5+ năm", target: 5, suffix: "+ năm" },
  {
    label: "• Giảm thời gian tải trang",
    value: "60%",
    target: 60,
    suffix: "%",
  },
  { label: "• Junior đã mentor", value: "5", target: 5, suffix: "" },
  { label: "• Tăng năng suất", value: "30%", target: 30, suffix: "%" },
];

/**
 * The owner's intro, in Vietnamese: the headline title is "Senior Frontend
 * Engineer" (since 2026-12-05; it was "Fullstack Developer" from 2026-11-27,
 * see SITE_TITLE in lib/site.ts for why it went back), and the current job
 * title stays "Frontend Tech Lead". Paragraph one says who and where,
 * paragraph two what the strongest area is and which backend/infrastructure
 * work at SAPP gives the range beyond it. "Hơn 5 năm" counts from Minastik,
 * 10/2021. The meta descriptions for /about and /experience (lib/sections.ts)
 * restate this copy; change them together.
 */
const INTRO_PARAGRAPHS = [
  "Senior Frontend Engineer, hiện là Frontend Tech Lead tại SAPP Academy. Hơn 5 năm xây dựng hệ thống web cho EdTech và TravelTech, từ giao diện React/Next.js tới backend NestJS, Spring Boot và hạ tầng cloud.",
  "Mạnh nhất ở frontend, với kiến trúc monorepo, tối ưu hiệu năng và quy trình kỹ thuật cho team. Ở SAPP tôi làm thêm phần backend và hạ tầng: tích hợp cổng thanh toán Payoo POS trên NestJS, và dẫn dắt đợt chuyển server dev, GitLab, database production từ AWS sang CMC Cloud mà không thuê thêm máy.",
];

/**
 * The Vietnamese copy, gathered for the window to pick by locale. The English
 * is `EN_ABOUT` in src/i18n/en.ts, same shape and the same four counters.
 */
const VI_COPY: AboutCopy = {
  greeting: "Xin chào, tôi là Hà.",
  paragraphs: INTRO_PARAGRAPHS,
  counters: ABOUT_COUNTERS,
  timeline: VI_TIMELINE,
};

/** The roll captured on the live site settles in a little over a second. */
const COUNT_DURATION = 1200;

/** Ease-out cubic — fast off the mark, gliding into the final value. */
function easeOut(t: number): number {
  return 1 - (1 - t) ** 3;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** The server cannot know the preference; assume full motion and correct on hydration. */
function getReducedMotionServerSnapshot(): boolean {
  return false;
}

/**
 * Body of the "About" window ("About") — the chrome comes from
 * `WindowFrame`, which renders `children` flush against the 44px title bar, so
 * the 50px gap down to the content (which starts at y = 93) is supplied here.
 *
 * The body is TWO regions stacked on the measured 52px rhythm:
 *
 *   Region 1  the measured 330x371 portrait, a 24px gap, and the 470px column
 *             holding the intro, the counters, Expertise and Stack.
 *   Region 2  Experience, full width across the whole 824px.
 *
 * That split is load-bearing, not cosmetic. A sticky element is confined to its
 * containing block, so region 1's row IS the definition of how far the portrait
 * pins: it releases the moment Stack ends. Merging the regions back into one row
 * would pin the portrait all the way to the bottom of the window.
 *
 * The four counters hold the ONE animation in this window: the live DOM stacks
 * two `<h2>`s inside an `overflow: clip` column and was captured mid-flight at
 * `45+` / `0+`, which is Framer's Counter rolling from zero on mount. Nothing
 * else here reacts — no hover, no clicks, no links.
 *
 * Below 880px the live site clips rather than reflows; stacking the portrait
 * above the column, and dropping the counters to one per row below 560px, are
 * our own graceful fallback rather than measurements.
 *
 * DIVERGENCES FROM THE LIVE SITE, all requested (see ARTIFACT_MANIFEST.md):
 *   - the portrait pins (the live one scrolls away — measured);
 *   - Experience is a climbing timeline, not a three-column table, and runs full
 *     width instead of inside the 470px column;
 *   - Stack items carry brand logos, not bullets;
 *   - the second column of Expertise and Stack is half the 470px column, so it
 *     sits under the second counter, replacing a measured flush-right 155px;
 *   - the template's fourth block, "Tools I Use", is dropped entirely.
 */
interface AboutWindowProps {
  /**
   * Whether the counters roll up from zero. False for the window /about boots
   * with: it is in the server HTML with the settled figures and on screen from
   * the first paint (deep links have no splash), so a roll would visibly drop
   * "5+ năm" to "0+ năm" and count back up. Opening About from the desktop
   * mounts it fresh and rolls as before.
   */
  rollCounters?: boolean;
}

export function AboutWindow({ rollCounters = true }: AboutWindowProps) {
  const copy = useLocale() === "en" ? EN_ABOUT : VI_COPY;
  const reduced = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotion,
    getReducedMotionServerSnapshot,
  );
  const animate = rollCounters && !reduced;
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!animate) return;
    let frame = 0;
    let start: number | null = null;

    // Driven from rAF rather than the effect body, so no synchronous setState.
    const step = (now: number) => {
      start ??= now;
      const elapsed = Math.min((now - start) / COUNT_DURATION, 1);
      setProgress(easeOut(elapsed));
      if (elapsed < 1) frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [animate]);

  // The settled figures until hydration. /about renders this window on the
  // server, and a crawler reading "0 năm" and "0%" there would be reading the
  // first frame of an animation as fact. After hydration the roll plays only
  // for a window opened from the desktop (see `rollCounters`).
  const hydrated = useHydrated();
  const settled = !hydrated || !animate || progress >= 1;

  return (
    <div className="pt-[50px]">
      {/* Content — the two regions, on the same 52px rhythm as everything else. */}
      <div className="flex w-full flex-col gap-[52px] px-5 pb-[60px]">
        {/* Region 1 — portrait beside the 470px column. This row is the
            portrait's sticky containing block, so the pin releases here. */}
        <div className="flex w-full flex-col items-start justify-center gap-6 min-[880px]:flex-row">
          <Image
            src={`${PORTOS_ASSETS}/images/Le_Ngoc_Ha.jpg`}
            alt="Lê Ngọc Hà"
            width={330}
            height={371}
            sizes="(min-width: 880px) 330px, 100vw"
            // Tailwind preflight forces `img { height: auto }`, so the measured
            // 330x371 crop has to be re-stated in CSS.
            //
            // `sticky top-[94px]` is a DIVERGENCE from the live site, added on
            // request. Verified against the original: scrolling its About body by
            // 500px moves the portrait by exactly 500px, and no ancestor in six
            // levels carries `position: sticky`.
            //
            // 94px = 44 (title bar) + 50 (the content gap below it), and the 44 is
            // the part that is easy to get wrong. `.portos-scroll` starts at the
            // WINDOW's top edge with `padding-top: 0`, and the title bar is painted
            // OVER it — so a sticky offset is measured from the top of the title
            // bar, not from below it. `top-[50px]` therefore looks correct and is
            // not: it pins the portrait 6px under the title bar and makes it jump
            // 44px on first scroll. Measured: scrollport top 68, portrait at rest
            // 162, so the offset that holds it perfectly still is 162 - 68 = 94.
            //
            // Scoped to >=880px because below that the row stacks into a column,
            // where pinning the portrait would push all the text off-screen.
            className="aspect-[330/371] w-full rounded-none object-cover min-[880px]:sticky min-[880px]:top-[94px] min-[880px]:aspect-auto min-[880px]:h-[371px] min-[880px]:w-[330px] min-[880px]:shrink-0 min-[880px]:self-start"
          />

          {/* The text column. `flex-1` rather than the measured `w-[470px]`, and
              that is not a loosening — it DERIVES the same 470. The content box
              is 824, the portrait is a fixed 330, the gap is 24, so what is left
              is exactly 470. Writing it as a constraint instead of a constant
              means the column also absorbs the extra width when the window is
              maximised, where a hard 470 would leave the row marooned in the
              middle with the portrait. */}
          <div className="flex w-full flex-col items-start gap-[52px] min-[880px]:flex-1">
            {/* Title Wrapper */}
            <div className="flex w-full flex-col items-start gap-8">
              {/* Intro */}
              <div className="flex w-full flex-col items-start gap-5">
                {/* Title & Details */}
                <div className="flex w-full flex-col gap-4">
                  <h3 className="font-display text-[32px] leading-[38.4px] tracking-[-0.32px] text-black">
                    {copy.greeting}
                  </h3>
                  {/* Details */}
                  <div className="flex w-full flex-col gap-3">
                    {copy.paragraphs.map((paragraph) => (
                      <p
                        key={paragraph}
                        className="font-display text-[14px] leading-[19.6px] tracking-[-0.14px] text-black"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Signature — Inspiration, not SF Pro. */}
                <h2 className="font-signature text-[72px] leading-[86.4px] tracking-[-2.88px] text-black">
                  Hà
                </h2>
              </div>

              {/* All Counters — two rows of two, 19px apart. */}
              <div className="flex w-full flex-col gap-8">
                {[copy.counters.slice(0, 2), copy.counters.slice(2)].map(
                  (row) => (
                    <div
                      key={row[0].label}
                      className="flex w-full flex-col gap-8 min-[560px]:flex-row min-[560px]:gap-[19px]"
                    >
                      {row.map((counter) => (
                        <div
                          key={counter.label}
                          className="flex-1 overflow-clip border-t border-black/10 pt-2"
                        >
                          <div className="flex flex-col items-start gap-[2px]">
                            <p className="font-display text-[14px] leading-[19.6px] tracking-[-0.14px] text-black/70">
                              {counter.label}
                            </p>
                            <h2 className="font-display text-left text-[20px] leading-[28px] font-bold tracking-[-0.4px] text-black">
                              {settled
                                ? counter.value
                                : `${Math.round(counter.target * progress)}${counter.suffix}`}
                            </h2>
                          </div>
                        </div>
                      ))}
                    </div>
                  ),
                )}
              </div>

              {/* The source template had a two-up block of team-member photo cards
                  here (Ethan Carter / Sophia Bennett — stock people). Removed rather
                  than refilled: there is no real content for it, and reusing the
                  stock portraits under a different name would be inventing people.
                  Restore the block if two genuine images turn up (workplace shots,
                  project screenshots) — the markup is in git history. */}
            </div>

            {/* Expertise + Stack — the last blocks the portrait stays beside. */}
            <AboutBulletBlocks />
          </div>
        </div>

        {/* Region 2 — full width, portrait released. */}
        <AboutExperience entries={copy.timeline} />

        {/* Region 3 — what colleagues say. Renders nothing when this
            deployment has no entry it may show (see data/testimonials.ts). */}
        <AboutTestimonials />
      </div>
    </div>
  );
}
