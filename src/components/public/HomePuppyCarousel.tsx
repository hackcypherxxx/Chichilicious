"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { PuppyCard } from "@/components/public/PuppyCard";
import type { PuppyCardDTO } from "@/features/puppies/service";
import { cn } from "@/lib/utils";

interface HomePuppyCarouselProps {
  puppies: PuppyCardDTO[];
  reservedCount: number;
  upcomingCount: number;
}

/**
 * Luxury Editorial Lookbook Carousel for the Homepage.
 * - Tactile scroll-snap + desktop pointer-drag + keyboard arrow navigation.
 * - Calibrated card widths so the next companion peeks gracefully at the edge.
 * - Architectural Prev/Next controls, live progress rail, and a dark Ink closing lookbook plate.
 */
export function HomePuppyCarousel({
  puppies,
  reservedCount,
  upcomingCount,
}: HomePuppyCarouselProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const dragState = React.useRef({
    isDown: false,
    startX: 0,
    startScrollLeft: 0,
    didDrag: false,
  });

  const [activeIndex, setActiveIndex] = React.useState(0);
  const [canPrev, setCanPrev] = React.useState(false);
  const [canNext, setCanNext] = React.useState(puppies.length > 1);
  const [progress, setProgress] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);

  const totalSlides = puppies.length;

  const syncScrollMetrics = React.useCallback(() => {
    const el = trackRef.current;
    if (!el) return;

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const current = el.scrollLeft;

    setCanPrev(current > 8);
    setCanNext(current < maxScroll - 8);
    setProgress(maxScroll > 0 ? Math.min(1, Math.max(0, current / maxScroll)) : 1);

    const cards = el.querySelectorAll<HTMLElement>("[data-carousel-slide]");
    if (cards.length === 0) return;

    let nearestIdx = 0;
    let nearestDist = Number.POSITIVE_INFINITY;
    const trackLeft = el.getBoundingClientRect().left;
    cards.forEach((card, idx) => {
      const dist = Math.abs(card.getBoundingClientRect().left - trackLeft);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIdx = idx;
      }
    });
    setActiveIndex(Math.min(nearestIdx, totalSlides - 1));
  }, [totalSlides]);

  React.useEffect(() => {
    syncScrollMetrics();
    window.addEventListener("resize", syncScrollMetrics, { passive: true });
    return () => window.removeEventListener("resize", syncScrollMetrics);
  }, [syncScrollMetrics]);

  const scrollBySlide = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const firstSlide = el.querySelector<HTMLElement>("[data-carousel-slide]");
    const step = firstSlide ? firstSlide.offsetWidth + 32 : el.clientWidth * 0.78;
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const scrollToSlide = (index: number) => {
    const el = trackRef.current;
    if (!el) return;
    const slides = el.querySelectorAll<HTMLElement>("[data-carousel-slide]");
    const target = slides[index];
    if (!target) return;
    el.scrollTo({ left: target.offsetLeft, behavior: "smooth" });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || e.button !== 0) return;
    dragState.current = {
      isDown: true,
      startX: e.pageX,
      startScrollLeft: el.scrollLeft,
      didDrag: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || !dragState.current.isDown) return;
    const delta = e.pageX - dragState.current.startX;
    if (Math.abs(delta) > 6) {
      dragState.current.didDrag = true;
    }
    if (dragState.current.didDrag) {
      e.preventDefault();
      el.scrollLeft = dragState.current.startScrollLeft - delta * 1.15;
    }
  };

  const endDrag = () => {
    dragState.current.isDown = false;
    setIsDragging(false);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragState.current.didDrag) {
      e.preventDefault();
      e.stopPropagation();
      dragState.current.didDrag = false;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollBySlide(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollBySlide(-1);
    }
  };

  return (
    <div
      className="mt-12"
      role="region"
      aria-roledescription="carousel"
      aria-label="Available American Chihuahua puppies"
      onKeyDown={handleKeyDown}
    >
      {/* Editorial Section Header + Architectural Carousel Controls */}
      <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-burnt-orange-text">
            Current Nursery Lookbook
          </p>
          <h2 className="mt-2.5 font-sans text-3xl leading-[1.06] font-bold tracking-[-0.032em] text-ink sm:text-5xl">
            Currently <span className="font-serif font-normal italic">available companions</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-5 sm:justify-start lg:justify-end">
          <span className="text-xs font-medium tracking-[0.14em] uppercase text-ink/60 tabular-ledger">
            {activeIndex + 1} of {totalSlides}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => scrollBySlide(-1)}
              disabled={!canPrev}
              aria-label="Previous puppy"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-ink/22 bg-transparent text-ink transition-all duration-220 hover:border-ink hover:bg-ink hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burnt-orange disabled:cursor-not-allowed disabled:opacity-28 disabled:hover:border-ink/22 disabled:hover:bg-transparent disabled:hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollBySlide(1)}
              disabled={!canNext}
              aria-label="Next puppy"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-ink/22 bg-transparent text-ink transition-all duration-220 hover:border-ink hover:bg-ink hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burnt-orange disabled:cursor-not-allowed disabled:opacity-28 disabled:hover:border-ink/22 disabled:hover:bg-transparent disabled:hover:text-ink"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <Link
            href="/puppies"
            className="editorial-link hidden items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:text-burnt-orange-text sm:inline-flex"
          >
            Full Catalogue
            <ArrowUpRight className="h-3.5 w-3.5 text-burnt-orange-text" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Horizontal Swipe & Drag Track */}
      <div className="relative">
        <div
          ref={trackRef}
          tabIndex={0}
          onScroll={syncScrollMetrics}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={endDrag}
          onMouseLeave={endDrag}
          onClickCapture={handleClickCapture}
          className={cn(
            "no-scrollbar flex gap-6 overflow-x-auto pb-4 sm:gap-8 lg:gap-9",
            isDragging
              ? "cursor-grabbing select-none"
              : "cursor-grab snap-x snap-mandatory scroll-smooth"
          )}
        >
          {puppies.map((puppy, idx) => (
            <div
              key={puppy.id}
              data-carousel-slide
              className="w-[82vw] max-w-[345px] shrink-0 snap-start sm:w-[46vw] sm:max-w-[380px] lg:w-[31.5%] lg:min-w-[330px] lg:max-w-[420px]"
            >
              <PuppyCard puppy={puppy} priority={idx < 2} />
            </div>
          ))}

          {/* Editorial Closing Lookbook Plate (Dark Ink Folio Card) */}
          <div className="w-[78vw] max-w-[335px] shrink-0 snap-start sm:w-[44vw] sm:max-w-[365px] lg:w-[29%] lg:min-w-[310px] lg:max-w-[390px]">
            <Link
              href="/puppies"
              className="group relative flex h-full min-h-[430px] flex-col justify-between overflow-hidden rounded-[3px] bg-ink p-8 text-cream transition-transform duration-400 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burnt-orange sm:p-9"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-burnt-orange">
                  Complete Ledger
                </span>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-cream/20 text-cream transition-all duration-260 group-hover:border-burnt-orange group-hover:bg-burnt-orange group-hover:text-ink">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="my-auto py-8">
                <p className="font-serif text-[2.25rem] leading-[1.08] font-normal tracking-[-0.02em] text-cream">
                  Browse the <span className="italic text-burnt-orange">entire nursery</span>{" "}
                  catalogue.
                </p>
                <p className="mt-4 text-sm leading-relaxed text-cream/70">
                  Filter by coat type, sex, availability, and shortlist your favorite companions
                  across every current and upcoming litter.
                </p>
              </div>

              <div className="space-y-3 border-t border-cream/15 pt-5 text-xs tracking-[0.14em] uppercase text-cream/72 tabular-ledger">
                <div className="flex items-center justify-between">
                  <span>Available Now</span>
                  <span className="font-semibold text-cream">{puppies.length}</span>
                </div>
                {reservedCount > 0 ? (
                  <div className="flex items-center justify-between">
                    <span>Reserved</span>
                    <span className="font-semibold text-cream">{reservedCount}</span>
                  </div>
                ) : null}
                {upcomingCount > 0 ? (
                  <div className="flex items-center justify-between">
                    <span>Upcoming Litters</span>
                    <span className="font-semibold text-cream">{upcomingCount}</span>
                  </div>
                ) : null}
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Architectural Hairline Progress Rail + Slide Stepper */}
      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative h-[2px] flex-1 overflow-hidden bg-ink/12">
          <div
            aria-hidden="true"
            className="h-full origin-left bg-burnt-orange transition-transform duration-300 ease-out"
            style={{
              transform: `scaleX(${Math.max(1 / Math.max(totalSlides, 1), progress)})`,
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Jump to puppy">
            {puppies.map((puppy, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={puppy.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`View ${puppy.name}`}
                  onClick={() => scrollToSlide(idx)}
                  className={cn(
                    "h-2 rounded-full transition-all duration-260 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burnt-orange",
                    isActive ? "w-7 bg-ink" : "w-2 bg-ink/22 hover:bg-burnt-orange"
                  )}
                />
              );
            })}
          </div>

          <Link
            href="/puppies"
            className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-burnt-orange-text sm:hidden"
          >
            All Puppies
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
