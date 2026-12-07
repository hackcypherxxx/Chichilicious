"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowRight, Pause, Play, Sparkles } from "lucide-react";
import { SILK_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface MotionHeroFrame {
  src: string;
  alt: string;
  chapter: string;
  focalPos?: string;
  /** Subtle Ken Burns start/end camera drift for organic cinema motion */
  drift?: {
    fromScale: number;
    toScale: number;
    fromX: string;
    toX: string;
    fromY: string;
    toY: string;
  };
}

export interface EditorialMotionHeroProps {
  kicker: string;
  titleLead: string;
  titleItalic: string;
  description: string;
  frames: MotionHeroFrame[];
  statusPill?: string;
  liveMetrics?: { label: string; value: string }[];
  primaryAction?: { label: string; href: string; isAnchor?: boolean };
  secondaryAction?: { label: string; href: string };
  className?: string;
}

const DEFAULT_DRIFTS = [
  { fromScale: 1.02, toScale: 1.11, fromX: "0%", toX: "-2%", fromY: "0%", toY: "-1.5%" },
  { fromScale: 1.1, toScale: 1.02, fromX: "-1.8%", toX: "1.5%", fromY: "-1%", toY: "1%" },
  { fromScale: 1.03, toScale: 1.12, fromX: "1.5%", toX: "-1.5%", fromY: "1%", toY: "-1.2%" },
  { fromScale: 1.11, toScale: 1.03, fromX: "1%", toX: "-1.8%", fromY: "-1.2%", toY: "1%" },
] as const;

const SLIDE_DURATION_MS = 7200;

export function EditorialMotionHero({
  kicker,
  titleLead,
  titleItalic,
  description,
  frames,
  statusPill,
  liveMetrics = [],
  primaryAction,
  secondaryAction,
  className,
}: EditorialMotionHeroProps) {
  const prefersReduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(true);
  const [isHovered, setIsHovered] = React.useState(false);

  const count = frames.length;
  const shouldAdvance = count > 1 && isPlaying && !isHovered && !prefersReduced;

  React.useEffect(() => {
    if (!shouldAdvance) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % count);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(id);
  }, [shouldAdvance, count]);

  const activeFrame = frames[activeIdx] ?? frames[0];
  if (!activeFrame) return null;

  const drift = activeFrame.drift ?? DEFAULT_DRIFTS[activeIdx % DEFAULT_DRIFTS.length]!;

  return (
    <section
      aria-label={`${titleLead} ${titleItalic}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "relative overflow-hidden rounded-[22px] border border-ink/12 bg-ink shadow-[0_32px_80px_-34px_rgba(17,17,17,0.45)] sm:rounded-[26px]",
        "min-h-[390px] sm:min-h-[480px] lg:min-h-[540px]",
        className
      )}
    >
      {/* Living Ken Burns Moving-Picture Background Stage */}
      <div className="absolute inset-0 overflow-hidden">
        <AnimatePresence initial={false} mode="sync">
          <motion.div
            key={activeFrame.src}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.25 : 1.15, ease: SILK_EASE }}
            className="absolute inset-0 h-full w-full"
          >
            <motion.div
              initial={
                prefersReduced
                  ? { scale: 1, x: "0%", y: "0%" }
                  : { scale: drift.fromScale, x: drift.fromX, y: drift.fromY }
              }
              animate={
                prefersReduced || !isPlaying
                  ? { scale: 1.04, x: "0%", y: "0%" }
                  : { scale: drift.toScale, x: drift.toX, y: drift.toY }
              }
              transition={{
                duration: prefersReduced ? 0 : SLIDE_DURATION_MS / 1000 + 1.2,
                ease: "linear",
              }}
              className="relative h-full w-full will-change-transform"
            >
              <Image
                src={activeFrame.src}
                alt={activeFrame.alt}
                fill
                priority={activeIdx === 0}
                sizes="(max-width: 768px) 100vw, (max-width: 1440px) 94vw, 1380px"
                style={{ objectPosition: activeFrame.focalPos || "50% 42%" }}
                className="object-cover"
              />
            </motion.div>
          </motion.div>
        </AnimatePresence>

        {/* Warm cinematic multi-layer gradient scrim for crisp luxury contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/88 via-ink/38 to-ink/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink/72 via-ink/24 to-transparent"
        />
      </div>

      {/* Foreground Content Layout */}
      <div className="relative z-10 flex min-h-[390px] flex-col justify-between p-5 sm:min-h-[480px] sm:p-9 lg:min-h-[540px] lg:p-12">
        {/* Top Row: Live Status Capsule & Live Nursery Counters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-ink/55 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.14em] uppercase text-cream backdrop-blur-md">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-burnt-orange opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-burnt-orange" />
            </span>
            <span>{kicker}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {statusPill ? (
              <span className="hidden items-center gap-1.5 rounded-full border border-cream/18 bg-ink/45 px-3.5 py-1.5 text-[11px] font-medium text-cream/90 backdrop-blur-md sm:inline-flex">
                <Sparkles className="h-3 w-3 text-burnt-orange" aria-hidden="true" />
                {statusPill}
              </span>
            ) : null}
            {liveMetrics.length > 0 ? (
              <div className="inline-flex items-center divide-x divide-cream/18 rounded-full border border-cream/20 bg-ink/55 px-1.5 py-1 text-xs text-cream backdrop-blur-md">
                {liveMetrics.map((metric) => (
                  <div key={metric.label} className="flex items-baseline gap-1.5 px-3 py-0.5">
                    <span className="font-semibold text-cream tabular-ledger">{metric.value}</span>
                    <span className="text-[11px] text-cream/72">{metric.label}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* Bottom Row: Editorial Headline, CTAs & Motion Reel Controls */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h1 className="font-serif text-4xl leading-[1.02] font-normal tracking-[-0.02em] text-cream sm:text-5xl lg:text-[4.25rem]">
              {titleLead} <span className="font-light italic text-cream/95">{titleItalic}</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-cream/85 sm:text-base">
              {description}
            </p>

            {primaryAction || secondaryAction ? (
              <div className="mt-7 flex flex-wrap items-center gap-3">
                {primaryAction ? (
                  primaryAction.isAnchor ? (
                    <a
                      href={primaryAction.href}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-burnt-orange px-6 py-2.5 text-sm font-medium text-white shadow-[0_12px_30px_-10px_rgba(217,84,30,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-burnt-orange-hover active:scale-[0.98]"
                    >
                      <span>{primaryAction.label}</span>
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      href={primaryAction.href}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-burnt-orange px-6 py-2.5 text-sm font-medium text-white shadow-[0_12px_30px_-10px_rgba(217,84,30,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-burnt-orange-hover active:scale-[0.98]"
                    >
                      <span>{primaryAction.label}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )
                ) : null}
                {secondaryAction ? (
                  <Link
                    href={secondaryAction.href}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-cream/30 bg-cream/12 px-5 py-2.5 text-sm font-medium text-cream backdrop-blur-md transition-all duration-200 hover:bg-cream/22 active:scale-[0.98]"
                  >
                    <span>{secondaryAction.label}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Motion Reel Chapter Indicator & Controls */}
          {count > 1 ? (
            <div className="flex flex-col items-start gap-3 lg:col-span-5 lg:items-end">
              <div className="w-full max-w-sm rounded-2xl border border-cream/18 bg-ink/55 p-3.5 backdrop-blur-md">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream/65">
                      Nursery Lookbook
                    </p>
                    <p className="mt-0.5 truncate text-xs font-medium text-cream">
                      {activeFrame.chapter}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? "Pause hero motion reel" : "Play hero motion reel"}
                    aria-pressed={!isPlaying}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cream/22 bg-cream/10 text-cream transition-colors hover:bg-cream/22"
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5 translate-x-[0.5px]" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Progress Bar Chapters */}
                <div
                  role="tablist"
                  aria-label="Hero motion scenes"
                  className="mt-3 grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
                >
                  {frames.map((frame, idx) => {
                    const isCurrent = idx === activeIdx;
                    const isPast = idx < activeIdx;
                    return (
                      <button
                        key={frame.src}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`Scene ${idx + 1}: ${frame.chapter}`}
                        onClick={() => setActiveIdx(idx)}
                        className="group relative h-1.5 overflow-hidden rounded-full bg-cream/24 transition-colors hover:bg-cream/40"
                      >
                        {isPast ? (
                          <span className="absolute inset-0 rounded-full bg-cream/80" />
                        ) : isCurrent ? (
                          <motion.span
                            key={`${activeIdx}-${isPlaying}-${isHovered}`}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: shouldAdvance ? 1 : 0.45 }}
                            transition={{
                              duration: shouldAdvance ? SLIDE_DURATION_MS / 1000 : 0.25,
                              ease: "linear",
                            }}
                            style={{ transformOrigin: "left center" }}
                            className="absolute inset-0 rounded-full bg-burnt-orange"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
