"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Bookmark, Search } from "lucide-react";
import { PuppyCard } from "./PuppyCard";
import { SavePuppyButton } from "./SavePuppyButton";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import type { PuppyCardDTO } from "@/features/puppies/service";
import { APPLE_EASE } from "@/lib/motion";
import { useSavedPuppies } from "@/lib/saved-puppies";
import { computeAgeFromDob, formatCurrencyCents, cn } from "@/lib/utils";

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "available", label: "Available" },
  { value: "reserved", label: "Reserved" },
  { value: "placed", label: "Placed" },
  { value: "upcoming", label: "Upcoming" },
] as const;

export function PuppyFilterGrid({ puppies }: { puppies: PuppyCardDTO[] }) {
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [coatFilter, setCoatFilter] = React.useState<string>("all");
  const [sexFilter, setSexFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"featured" | "youngest" | "fee_asc">("featured");
  const [savedOnly, setSavedOnly] = React.useState(false);
  const { savedSlugs, count: savedCount } = useSavedPuppies();
  const prefersReduced = useReducedMotion();

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = puppies.filter((p) => {
      if (savedOnly && !savedSlugs.includes(p.slug)) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (coatFilter !== "all" && p.coatType !== coatFilter) return false;
      if (sexFilter !== "all" && p.sex !== sexFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.coatColor} ${p.coatType} ${p.litterName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "youngest") {
      return [...list].sort((a, b) => new Date(b.dob).getTime() - new Date(a.dob).getTime());
    }
    if (sortBy === "fee_asc") {
      return [...list].sort(
        (a, b) =>
          (a.feeEnabled && a.placementFeeCents !== null
            ? a.placementFeeCents
            : Number.MAX_SAFE_INTEGER) -
          (b.feeEnabled && b.placementFeeCents !== null
            ? b.placementFeeCents
            : Number.MAX_SAFE_INTEGER)
      );
    }
    return list;
  }, [puppies, statusFilter, coatFilter, sexFilter, searchQuery, sortBy, savedOnly, savedSlugs]);

  const featured =
    filtered.length >= 2 &&
    !savedOnly &&
    !searchQuery.trim() &&
    sortBy === "featured" &&
    statusFilter === "all" &&
    coatFilter === "all" &&
    sexFilter === "all"
      ? filtered[0]
      : null;
  const remaining = featured ? filtered.slice(1) : filtered;

  return (
    <div className="space-y-12">
      {/* Architectural Hairline Filter Bar with Sliding Active Pill */}
      <div className="flex flex-col gap-5 border-y border-ink/18 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter by availability status"
          className="flex flex-wrap items-center gap-2"
        >
          {STATUS_FILTERS.map((f) => {
            const active = !savedOnly && statusFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSavedOnly(false);
                  setStatusFilter(f.value);
                }}
                className={cn(
                  "relative min-h-10 rounded-[4px] border px-4 text-xs font-medium uppercase tracking-[0.14em] transition-colors duration-200",
                  active
                    ? "border-ink text-cream"
                    : "border-ink/18 bg-transparent text-ink hover:border-burnt-orange hover:text-burnt-orange-text"
                )}
              >
                {active ? (
                  <motion.span
                    layoutId={prefersReduced ? undefined : "catalog-status-pill"}
                    transition={{ duration: 0.26, ease: APPLE_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-[3px] bg-ink"
                  />
                ) : null}
                <span>{f.label}</span>
              </button>
            );
          })}

          {savedCount > 0 ? (
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((prev) => !prev)}
              className={cn(
                "inline-flex min-h-10 items-center gap-1.5 rounded-[4px] border px-3.5 text-xs font-medium uppercase tracking-[0.14em] transition-colors duration-200",
                savedOnly
                  ? "border-burnt-orange bg-burnt-orange text-ink"
                  : "border-ink/18 bg-cream-elevated text-ink hover:border-burnt-orange hover:text-burnt-orange-text"
              )}
            >
              <Bookmark
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5",
                  savedOnly ? "fill-ink" : "fill-burnt-orange text-burnt-orange"
                )}
              />
              <span>Saved ({savedCount})</span>
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 items-center gap-3 sm:flex sm:flex-wrap sm:gap-4">
          <div className="relative col-span-2 sm:w-auto">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-0 h-3.5 w-3.5 -translate-y-1/2 text-ink/55"
            />
            <label htmlFor="cat-search" className="sr-only">
              Search puppies by name or coat color
            </label>
            <input
              id="cat-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or color"
              className="min-h-11 w-full border-b border-ink/25 bg-transparent pr-2 pl-5 text-sm text-ink placeholder:text-ink/50 transition-colors focus:border-burnt-orange focus:outline-none sm:min-h-10 sm:w-44"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="cat-coat" className="kicker shrink-0 text-ink/72">
              Coat
            </label>
            <select
              id="cat-coat"
              value={coatFilter}
              onChange={(e) => setCoatFilter(e.target.value)}
              className="min-h-10 min-w-0 flex-1 border-b border-ink/25 bg-transparent px-1.5 text-sm text-ink transition-colors focus:border-burnt-orange focus:outline-none sm:flex-none sm:px-2"
            >
              <option value="all">Smooth &amp; Long</option>
              <option value="smooth">Smooth</option>
              <option value="long">Long</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="cat-sex" className="kicker shrink-0 text-ink/72">
              Sex
            </label>
            <select
              id="cat-sex"
              value={sexFilter}
              onChange={(e) => setSexFilter(e.target.value)}
              className="min-h-10 min-w-0 flex-1 border-b border-ink/25 bg-transparent px-1.5 text-sm text-ink transition-colors focus:border-burnt-orange focus:outline-none sm:flex-none sm:px-2"
            >
              <option value="all">Male &amp; Female</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="cat-sort" className="kicker shrink-0 text-ink/72">
              Sort
            </label>
            <select
              id="cat-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "featured" | "youngest" | "fee_asc")}
              className="min-h-10 min-w-0 flex-1 border-b border-ink/25 bg-transparent px-1.5 text-sm text-ink transition-colors focus:border-burnt-orange focus:outline-none sm:flex-none sm:px-2"
            >
              <option value="featured">Featured</option>
              <option value="youngest">Youngest First</option>
              <option value="fee_asc">Fee: Low to High</option>
            </select>
          </div>

          <span className="justify-self-end text-xs uppercase tracking-[0.14em] text-ink/72 tabular-ledger sm:ml-auto">
            {filtered.length} {filtered.length === 1 ? "Companion" : "Companions"}
          </span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {filtered.length === 0 ? (
          <motion.div
            key="empty"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: APPLE_EASE }}
            className="border-b border-ink/18 py-14 text-center"
          >
            <p className="font-serif text-3xl font-normal text-ink">
              No companions match those filters right now.
            </p>
            <p className="mt-2 text-sm text-ink/78">
              Clear a filter above to see our full nursery ledger, or explore upcoming litters.
            </p>
          </motion.div>
        ) : (
          <motion.div
            key={`${statusFilter}-${coatFilter}-${sexFilter}-${savedOnly}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: APPLE_EASE }}
            className="space-y-14"
          >
            {/* Featured Editorial Spread when multiple puppies exist */}
            {featured ? (
              <article className="puppy-card-hover grid overflow-hidden rounded-[6px] border border-ink/18 bg-cream-elevated lg:grid-cols-12">
                <div className="relative overflow-hidden lg:col-span-6">
                  <Link
                    href={`/puppies/${featured.slug}`}
                    className="relative block h-full overflow-hidden"
                  >
                    <EditorialPhoto
                      publicId={featured.primaryPhoto?.publicId}
                      altText={
                        featured.primaryPhoto?.altText ||
                        `${featured.name}, ${featured.coatColor} Chihuahua puppy`
                      }
                      aspectRatio="4:5"
                      width={800}
                      focalX={featured.primaryPhoto?.focalX}
                      focalY={featured.primaryPhoto?.focalY}
                      isSample={featured.isSample}
                      imgClassName="puppy-card-photo"
                      className="h-full"
                    />
                  </Link>
                  <div className="absolute top-4 right-4 z-10">
                    <SavePuppyButton slug={featured.slug} puppyName={featured.name} />
                  </div>
                </div>
                <div className="flex flex-col justify-between p-8 sm:p-12 lg:col-span-6">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="kicker text-ink/72">Featured Companion</span>
                      <StatusBadge status={featured.status} />
                    </div>
                    <h2 className="mt-4 font-serif text-4xl font-normal text-ink sm:text-5xl">
                      <Link
                        href={`/puppies/${featured.slug}`}
                        className="transition-colors hover:text-burnt-orange-text"
                      >
                        {featured.name}
                      </Link>
                    </h2>

                    <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-ink/14 py-6 text-sm">
                      <div>
                        <dt className="kicker text-ink/72">Sex</dt>
                        <dd className="mt-1 font-medium capitalize text-ink">{featured.sex}</dd>
                      </div>
                      <div>
                        <dt className="kicker text-ink/72">Age</dt>
                        <dd className="mt-1 font-medium text-ink">
                          {featured.ageWeeks != null && featured.ageWeeks > 0
                            ? `${featured.ageWeeks} ${featured.ageWeeks === 1 ? "week" : "weeks"} old`
                            : computeAgeFromDob(featured.dob)}
                        </dd>
                      </div>
                      <div>
                        <dt className="kicker text-ink/72">Coat</dt>
                        <dd className="mt-1 font-medium text-ink">
                          {featured.coatType === "long" ? "Long Coat" : "Smooth Coat"}
                        </dd>
                      </div>
                      <div>
                        <dt className="kicker text-ink/72">Color</dt>
                        <dd className="mt-1 font-medium text-ink">{featured.coatColor}</dd>
                      </div>
                      {featured.feeEnabled && featured.placementFeeCents !== null ? (
                        <div className="col-span-2 flex items-baseline justify-between border-t border-ink/14 pt-4">
                          <dt className="kicker text-ink/72">Placement Fee</dt>
                          <dd className="font-serif text-2xl font-medium text-ink tabular-ledger">
                            {formatCurrencyCents(featured.placementFeeCents)}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                  </div>

                  <div className="mt-8 flex flex-wrap gap-4">
                    <Button asChild size="lg">
                      <Link href={`/puppies/${featured.slug}`}>
                        View Puppy Profile
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="lg">
                      <Link
                        href={`/apply?puppy=${featured.id}&name=${encodeURIComponent(featured.name)}`}
                      >
                        Inquire
                      </Link>
                    </Button>
                  </div>
                </div>
              </article>
            ) : null}

            <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
              {remaining.map((puppy, idx) => (
                <PuppyCard key={puppy.id} puppy={puppy} index={featured ? idx + 1 : idx} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
