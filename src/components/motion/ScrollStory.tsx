"use client";

import * as React from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowRight } from "lucide-react";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { APPLE_EASE, SCROLL_SPRING, SILK_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Subtle top-of-header hairline scroll progress indicator (2px Burnt Orange).
 * Driven purely by GPU scaleX transform via Motion useScroll + useSpring.
 */
export function ScrollProgressBar() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, SCROLL_SPRING);

  if (prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-burnt-orange/90 will-change-transform"
    />
  );
}

/**
 * Scroll-linked photographic parallax & gentle optical scale settle.
 * Strictly transform-only, automatically disabled under prefers-reduced-motion.
 */
export function ScrollParallaxFrame({
  children,
  className,
  offsetPx = 22,
}: {
  children: React.ReactNode;
  className?: string;
  offsetPx?: number;
}) {
  const prefersReduced = useReducedMotion();
  const ref = React.useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [-offsetPx, offsetPx]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.06, 1.02, 1.0]);

  if (prefersReduced) {
    return <div className={cn("overflow-hidden", className)}>{children}</div>;
  }

  return (
    <div ref={ref} className={cn("overflow-hidden", className)}>
      <motion.div style={{ y, scale }} className="h-full w-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

export interface DevelopmentChapter {
  weeks: string;
  title: string;
  body: string;
  caption: string;
  focalY: number;
  editorialSrc?: string;
  altText?: string;
}

/**
 * Flagship Apple-style Sticky Scroll Storytelling Sequence for Puppy Development (Weeks 0–12).
 *
 * - On desktop: left sticky editorial frame tracks scroll progress continuously, updating
 *   focal scale, chapter indicator rail, and synchronized caption plate while the right column
 *   progresses gracefully through each developmental milestone.
 * - On mobile & reduced-motion: zero pinning traps, clean vertical editorial flow.
 */
export function DevelopmentScrollStory({ chapters }: { chapters: DevelopmentChapter[] }) {
  const prefersReduced = useReducedMotion();
  const sectionRef = React.useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = React.useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 65%", "end 60%"],
  });

  const smoothProgress = useSpring(scrollYProgress, SCROLL_SPRING);
  const photoScale = useTransform(smoothProgress, [0, 1], [1.06, 1.0]);
  const photoY = useTransform(smoothProgress, [0, 1], [10, -10]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const clamped = Math.max(0, Math.min(0.999, latest));
    const idx = Math.min(chapters.length - 1, Math.floor(clamped * chapters.length));
    if (idx !== activeIndex) {
      setActiveIndex(idx);
    }
  });

  const currentChapter = chapters[activeIndex] ?? chapters[0];

  return (
    <section ref={sectionRef} className="bg-cream py-24 sm:py-32">
      <div className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-start">
          {/* Sticky Photographic Stage & Synchronized Progress Ledger */}
          <div className="lg:sticky lg:top-28 lg:col-span-5">
            <div className="relative overflow-hidden rounded-[6px] bg-cream-subtle">
              <motion.div
                style={prefersReduced ? undefined : { scale: photoScale, y: photoY }}
                className="relative aspect-[3/4] w-full will-change-transform"
              >
                <AnimatePresence initial={false}>
                  <motion.div
                    key={currentChapter?.editorialSrc || "/images/editorial/development-care.jpg"}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: prefersReduced ? 0.15 : 0.55, ease: SILK_EASE }}
                    className="absolute inset-0 h-full w-full"
                  >
                    <EditorialPhoto
                      editorialSrc={
                        currentChapter?.editorialSrc || "/images/editorial/development-care.jpg"
                      }
                      altText={
                        currentChapter?.altText ||
                        "Gentle hands in a cream knit sweater cradling a calm cream Chihuahua puppy against oatmeal linen by a sunlit window"
                      }
                      aspectRatio="3:4"
                      width={1200}
                      focalY={currentChapter?.focalY ?? 0.45}
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="h-full w-full"
                    />
                  </motion.div>
                </AnimatePresence>
              </motion.div>

              {/* Floating frosted-glass stage readout */}
              <div className="glass-cream absolute inset-x-4 bottom-4 rounded-[5px] border border-ink/12 px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-burnt-orange-text">
                    {currentChapter?.weeks}
                  </span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={activeIndex}
                    initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.28, ease: SILK_EASE }}
                    className="mt-1 text-xs leading-relaxed text-ink/85"
                  >
                    {currentChapter?.caption}
                  </motion.p>
                </AnimatePresence>
                {/* Continuous scroll-scrubbed Burnt Orange progress bar */}
                <div
                  aria-hidden="true"
                  className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-ink/12"
                >
                  <motion.div
                    style={{
                      scaleX: prefersReduced ? (activeIndex + 1) / chapters.length : smoothProgress,
                      transformOrigin: "0% 50%",
                    }}
                    className="h-full w-full bg-burnt-orange will-change-transform"
                  />
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs text-ink/72">
              Editorial photograph illustrating calm early handling · Not an available puppy
              listing.
            </p>
          </div>

          {/* Progressive Chapter Narrative Column */}
          <div className="lg:col-span-7 lg:pl-8">
            <p className="kicker text-ink/72">Puppy Development &amp; Socialization</p>
            <h2 className="type-headline mt-4 font-light text-ink">
              Twelve Weeks of <span className="italic">Unhurried Preparation</span>.
            </h2>
            <p className="type-lead prose-editorial mt-5 text-ink/78">
              Because Chihuahuas are deeply observant companions, early confidence is built gently—
              one calm voice, texture, and veterinary milestone at a time.
            </p>

            {/* Quick chapter selector pills */}
            <div
              role="tablist"
              aria-label="Development milestone stages"
              className="mt-8 flex flex-wrap gap-2"
            >
              {chapters.map((chapter, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={chapter.weeks}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      "min-h-9 rounded-full border px-3.5 text-xs font-medium tracking-wide transition-colors duration-200",
                      isActive
                        ? "border-ink bg-ink text-cream"
                        : "border-ink/18 bg-cream-elevated text-ink/78 hover:border-ink/40 hover:text-ink"
                    )}
                  >
                    {chapter.weeks}
                  </button>
                );
              })}
            </div>

            <ol className="mt-10 divide-y divide-ink/15 border-y border-ink/15">
              {chapters.map((chapter, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li
                    key={chapter.weeks}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className="relative py-8 pl-5 transition-opacity duration-300 sm:py-10 sm:pl-7"
                  >
                    {/* Active Burnt Orange rail */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-8 bottom-8 left-0 w-[2px] rounded-full transition-colors duration-300",
                        isActive ? "bg-burnt-orange" : "bg-ink/12"
                      )}
                    />
                    <motion.div
                      animate={
                        prefersReduced
                          ? undefined
                          : {
                              x: isActive ? 4 : 0,
                              opacity: isActive ? 1 : 0.78,
                            }
                      }
                      transition={{ duration: 0.3, ease: APPLE_EASE }}
                    >
                      <p
                        className={cn(
                          "kicker transition-colors duration-200",
                          isActive ? "text-burnt-orange-text" : "text-ink/72"
                        )}
                      >
                        {chapter.weeks}
                      </p>
                      <h3 className="mt-2 font-serif text-2xl font-normal text-ink sm:text-[1.9rem]">
                        {chapter.title}
                      </h3>
                      <p className="mt-2.5 max-w-xl text-base leading-relaxed text-ink/78">
                        {chapter.body}
                      </p>
                    </motion.div>
                  </li>
                );
              })}
            </ol>

            <div className="mt-9">
              <Link
                href="/puppy-development"
                className="editorial-link text-xs font-semibold uppercase tracking-[0.16em] text-burnt-orange-text"
              >
                Explore full development guide
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
