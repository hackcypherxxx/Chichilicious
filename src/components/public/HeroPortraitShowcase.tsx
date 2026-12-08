"use client";

import * as React from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, MapPin } from "lucide-react";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { SILK_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface HeroSlide {
  src: string;
  alt: string;
  caption: string;
  focalPos?: string;
}

const DEFAULT_HERO_SLIDES: [HeroSlide, ...HeroSlide[]] = [
  {
    src: "/images/editorial/hero-chihuahua.jpg",
    alt: "Fawn smooth-coat American Chihuahua seated gracefully on Belgian linen in warm morning window light",
    caption: "Smooth Coat · Morning Linen",
    focalPos: "50% 48%",
  },
  {
    src: "/images/editorial/hero-longcoat.jpg",
    alt: "Cream-and-fawn long-coat American Chihuahua seated poised beside sheer ivory linen curtains in golden daylight",
    caption: "Long Coat · Sunlit Travertine",
    focalPos: "50% 40%",
  },
  {
    src: "/images/editorial/hero-cuddle.jpg",
    alt: "Small fawn-and-white smooth-coat American Chihuahua resting calmly on a folded oatmeal cashmere throw",
    caption: "Home Raised · Quiet Cashmere",
    focalPos: "50% 45%",
  },
];

const MILESTONE_BARS = [28, 38, 52, 66, 82, 100];

const CARE_CHECKLIST = [
  { label: "Licensed veterinary wellness exam", meta: "Cleared", active: false },
  { label: "Vaccines & microchip documented", meta: "Logged", active: false },
  { label: "Daily in-home early socialization", meta: "12 wks", active: false },
  { label: "Family conversation & match", meta: "Open now", active: true },
];

export function HeroPortraitShowcase({
  customPublicId,
  customAlt,
  customCredit,
  customFocalX,
  customFocalY,
  locationBadge,
  availableCount = 0,
}: {
  customPublicId?: string | null;
  customAlt?: string | null;
  customCredit?: string | null;
  customFocalX?: number;
  customFocalY?: number;
  locationBadge?: string;
  availableCount?: number;
}) {
  const prefersReduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (customPublicId || prefersReduced || paused) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % DEFAULT_HERO_SLIDES.length);
    }, 6400);
    return () => window.clearInterval(id);
  }, [customPublicId, prefersReduced, paused]);

  const activeSlide = DEFAULT_HERO_SLIDES[activeIdx] ?? DEFAULT_HERO_SLIDES[0];
  const cleanLocation =
    locationBadge && !locationBadge.includes("[") && !locationBadge.includes("]")
      ? locationBadge.trim()
      : null;

  return (
    <div
      className="relative mx-auto w-full max-w-[36rem] pb-14 pl-0 sm:pb-12 sm:pl-10 lg:ml-auto lg:max-w-none lg:pl-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Signature Offset Burnt Orange Architectural Graphic Backing Block */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-7 right-0 bottom-11 left-6 rounded-[26px] bg-burnt-orange sm:top-8 sm:-right-3.5 sm:bottom-9 sm:left-16 lg:-right-4"
      />

      {/* Main Rounded Photographic Stage */}
      <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-[24px] border border-ink/10 bg-cream-subtle shadow-[0_28px_64px_-24px_rgba(17,17,17,0.3)] sm:aspect-[4/4.1] lg:aspect-[10/10.6]">
        {customPublicId ? (
          <EditorialPhoto
            publicId={customPublicId}
            altText={customAlt || "Chichilicious Puppies featured Chihuahua portrait"}
            aspectRatio="3:4"
            width={1400}
            focalX={customFocalX ?? 0.5}
            focalY={customFocalY ?? 0.5}
            priority
            className="aspect-auto h-full w-full"
            sizes="(max-width: 1024px) 100vw, 48vw"
          />
        ) : (
          <AnimatePresence initial={false}>
            <motion.div
              key={activeSlide.src}
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReduced ? 0.18 : 0.85, ease: SILK_EASE }}
              className="absolute inset-0 h-full w-full will-change-transform"
            >
              <Image
                src={activeSlide.src}
                alt={activeSlide.alt}
                fill
                priority={activeIdx === 0}
                sizes="(max-width: 1024px) 100vw, 48vw"
                style={{ objectPosition: activeSlide.focalPos || "50% 48%" }}
                className="object-cover"
              />
            </motion.div>
          </AnimatePresence>
        )}

        {/* Subtle warm editorial vignette for crisp floating widget legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/18 via-transparent to-ink/20"
        />

        {/* Top-Left Frosted Dark Location Pill — rendered only when location is provided */}
        {cleanLocation ? (
          <div className="glass-ink absolute top-4 left-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-cream/15 px-3.5 py-1.5 text-[11px] font-medium text-cream shadow-sm">
            <MapPin className="h-3 w-3 text-burnt-orange" aria-hidden="true" />
            <span>Home-raised in {cleanLocation}</span>
          </div>
        ) : null}

        {/* Top-Right Crisp White Milestone Micro-Card */}
        <div className="absolute top-4 right-4 z-10 hidden w-[156px] rounded-2xl border border-ink/10 bg-white/95 p-3.5 shadow-[0_18px_40px_-14px_rgba(17,17,17,0.28)] backdrop-blur-md sm:block">
          <p className="text-[10px] font-medium text-ink/65">Nursery stewardship</p>
          <p className="mt-0.5 font-sans text-2xl font-bold tracking-tight text-ink tabular-ledger">
            12 <span className="text-xs font-medium text-ink/70">wks</span>
          </p>
          <div aria-hidden="true" className="mt-2.5 flex h-7 items-end gap-1.5">
            {MILESTONE_BARS.map((pct, i) => (
              <span
                key={pct}
                style={{ height: `${pct}%` }}
                className={cn(
                  "flex-1 rounded-[3px]",
                  i === MILESTONE_BARS.length - 1 ? "bg-ink" : "bg-cream-subtle"
                )}
              />
            ))}
          </div>
        </div>

        {/* Minimal Portrait Switcher Pills (bottom-right inside stage) */}
        {!customPublicId ? (
          <div
            role="tablist"
            aria-label="Hero portrait gallery"
            className="glass-cream absolute right-4 bottom-4 z-10 flex items-center gap-1.5 rounded-full border border-ink/12 px-2 py-1.5"
          >
            {DEFAULT_HERO_SLIDES.map((slide, idx) => {
              const selected = idx === activeIdx;
              return (
                <button
                  key={slide.src}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Show portrait ${idx + 1}: ${slide.caption}`}
                  onClick={() => setActiveIdx(idx)}
                  className={cn(
                    "h-2 rounded-full transition-all duration-300",
                    selected ? "w-6 bg-burnt-orange" : "w-2 bg-ink/35 hover:bg-ink/65"
                  )}
                />
              );
            })}
          </div>
        ) : customCredit ? (
          <p className="glass-cream absolute right-4 bottom-4 z-10 rounded-full border border-ink/12 px-3 py-1 text-[11px] font-medium text-ink">
            {customCredit}
          </p>
        ) : null}
      </div>

      {/* Signature Overlapping Bottom-Left Crisp White Care Dossier Card */}
      <div className="relative z-20 -mt-16 ml-3 mr-6 rounded-2xl border border-ink/10 bg-white p-4 shadow-[0_24px_56px_-18px_rgba(17,17,17,0.28)] sm:absolute sm:bottom-2 sm:left-0 sm:m-0 sm:w-[304px] sm:p-5">
        <div className="flex items-center justify-between border-b border-ink/10 pb-2.5">
          <span className="text-xs font-semibold text-ink">Before go-home day</span>
          <span className="text-[11px] font-medium text-ink/60 tabular-ledger">
            {availableCount > 0 ? `${availableCount} available` : "Every puppy"}
          </span>
        </div>

        <ul className="mt-3 space-y-2.5">
          {CARE_CHECKLIST.map((item) => (
            <li key={item.label} className="flex items-center justify-between gap-3 text-xs">
              <span className="flex min-w-0 items-center gap-2.5 text-ink">
                {item.active ? (
                  <span
                    aria-hidden="true"
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-burnt-orange/45 bg-burnt-orange/12"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-burnt-orange" />
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-ink text-cream"
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                )}
                <span className="truncate font-medium text-ink/88">{item.label}</span>
              </span>
              <span
                className={cn(
                  "shrink-0 text-[11px] tabular-ledger",
                  item.active ? "font-semibold text-burnt-orange-text" : "text-ink/55"
                )}
              >
                {item.meta}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
