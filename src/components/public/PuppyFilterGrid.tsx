"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Search } from "lucide-react";
import { PuppyCard } from "./PuppyCard";
import { SavePuppyButton } from "./SavePuppyButton";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { Button } from "@/components/ui/Button";
import type { PuppyCardDTO } from "@/features/puppies/service";
import { APPLE_EASE } from "@/lib/motion";
import { useSavedPuppies } from "@/lib/saved-puppies";
import { formatCurrencyCents, cn } from "@/lib/utils";

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "available", label: "Available" },
  { value: "reserved", label: "Reserved" },
  { value: "placed", label: "Placed" },
  { value: "upcoming", label: "Upcoming" },
] as const;

const PAGE_SIZE_OPTIONS = [6, 9, 12] as const;

const FEATURED_STATUS_LABEL: Record<PuppyCardDTO["status"], { label: string; dotClass: string }> = {
  available: { label: "Available Now", dotClass: "bg-success" },
  reserved: { label: "Reserved", dotClass: "bg-burnt-orange" },
  upcoming: { label: "Upcoming", dotClass: "bg-ink/60" },
  placed: { label: "Placed", dotClass: "bg-ink/35" },
  archived: { label: "Archived", dotClass: "bg-ink/30" },
};

/**
 * Generates compact page number tokens with ellipses for large catalogs.
 * Example: [1, "ellipsis", 4, 5, 6, "ellipsis", 10]
 */
export function buildPaginationTokens(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const tokens: Array<number | "ellipsis"> = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) tokens.push("ellipsis");
  for (let p = windowStart; p <= windowEnd; p++) {
    tokens.push(p);
  }
  if (windowEnd < totalPages - 1) tokens.push("ellipsis");
  tokens.push(totalPages);

  return tokens;
}

const PAGE_CHANGE_EVENT = "chichi:catalog-page-change";

function subscribeUrlPage(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", callback);
  window.addEventListener(PAGE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(PAGE_CHANGE_EVENT, callback);
  };
}

function getClientUrlPage(): number {
  if (typeof window === "undefined") return 1;
  const raw = new URLSearchParams(window.location.search).get("page");
  const parsed = raw ? Number.parseInt(raw, 10) : 1;
  return Number.isFinite(parsed) && parsed > 1 ? parsed : 1;
}

function writeClientUrlPage(page: number) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (page <= 1) {
    url.searchParams.delete("page");
  } else {
    url.searchParams.set("page", String(page));
  }
  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(window.history.state, "", nextUrl);
    window.dispatchEvent(new Event(PAGE_CHANGE_EVENT));
  }
}

export function PuppyFilterGrid({ puppies }: { puppies: PuppyCardDTO[] }) {
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [coatFilter, setCoatFilter] = React.useState<string>("all");
  const [sexFilter, setSexFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"featured" | "youngest" | "fee_asc">("featured");
  const [savedOnly, setSavedOnly] = React.useState(false);
  const [pageSize, setPageSize] = React.useState<number>(6);
  const currentPage = React.useSyncExternalStore(subscribeUrlPage, getClientUrlPage, () => 1);
  const catalogTopRef = React.useRef<HTMLDivElement>(null);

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
        const hay =
          `${p.name} ${p.coatColor} ${p.coatType} ${p.litterName || ""} ${p.markings || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "youngest") {
      return [...list].sort((a, b) => {
        const aAge = a.ageWeeks ?? Number.MAX_SAFE_INTEGER;
        const bAge = b.ageWeeks ?? Number.MAX_SAFE_INTEGER;
        if (aAge !== bAge) return aAge - bAge;
        return new Date(b.dob).getTime() - new Date(a.dob).getTime();
      });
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

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const resetToFirstPage = () => writeClientUrlPage(1);

  const goToPage = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    if (clamped === safePage) return;
    writeClientUrlPage(clamped);
    catalogTopRef.current?.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
  };

  const resetAllFilters = () => {
    setStatusFilter("all");
    setCoatFilter("all");
    setSexFilter("all");
    setSearchQuery("");
    setSortBy("featured");
    setSavedOnly(false);
    writeClientUrlPage(1);
  };

  const startIndex = (safePage - 1) * pageSize;
  const pageItems = filtered.slice(startIndex, startIndex + pageSize);
  const showingFrom = filtered.length === 0 ? 0 : startIndex + 1;
  const showingTo = Math.min(filtered.length, startIndex + pageItems.length);

  // Featured editorial spread appears on Page 1 only when browsing unfiltered
  const showFeaturedSpread =
    safePage === 1 &&
    pageItems.length >= 2 &&
    !savedOnly &&
    !searchQuery.trim() &&
    sortBy === "featured" &&
    statusFilter === "all" &&
    coatFilter === "all" &&
    sexFilter === "all";

  const featured = showFeaturedSpread ? pageItems[0] : null;
  const gridItems = featured ? pageItems.slice(1) : pageItems;
  const paginationTokens = buildPaginationTokens(safePage, totalPages);

  return (
    <div ref={catalogTopRef} className="scroll-mt-24 space-y-12">
      {/* Architectural Hairline Filter Bar */}
      <div className="flex flex-col gap-5 border-y border-ink/16 py-5 lg:flex-row lg:items-center lg:justify-between">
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
                  resetToFirstPage();
                }}
                className={cn(
                  "relative min-h-10 rounded-[2px] border px-4 text-[11px] font-semibold uppercase tracking-[0.15em] transition-colors duration-200",
                  active
                    ? "border-ink text-cream"
                    : "border-ink/16 bg-transparent text-ink hover:border-burnt-orange hover:text-burnt-orange-text"
                )}
              >
                {active ? (
                  <motion.span
                    layoutId={prefersReduced ? undefined : "catalog-status-pill"}
                    transition={{ duration: 0.26, ease: APPLE_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-[1px] bg-ink"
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
              onClick={() => {
                setSavedOnly((prev) => !prev);
                resetToFirstPage();
              }}
              className={cn(
                "inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border px-3.5 text-[11px] font-semibold uppercase tracking-[0.15em] transition-colors duration-200",
                savedOnly
                  ? "border-burnt-orange bg-burnt-orange text-ink"
                  : "border-ink/16 bg-cream-elevated text-ink hover:border-burnt-orange hover:text-burnt-orange-text"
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
              onChange={(e) => {
                setSearchQuery(e.target.value);
                resetToFirstPage();
              }}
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
              onChange={(e) => {
                setCoatFilter(e.target.value);
                resetToFirstPage();
              }}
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
              onChange={(e) => {
                setSexFilter(e.target.value);
                resetToFirstPage();
              }}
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
              onChange={(e) => {
                setSortBy(e.target.value as "featured" | "youngest" | "fee_asc");
                resetToFirstPage();
              }}
              className="min-h-10 min-w-0 flex-1 border-b border-ink/25 bg-transparent px-1.5 text-sm text-ink transition-colors focus:border-burnt-orange focus:outline-none sm:flex-none sm:px-2"
            >
              <option value="featured">Featured</option>
              <option value="youngest">Youngest First</option>
              <option value="fee_asc">Fee: Low to High</option>
            </select>
          </div>

          <span className="justify-self-end text-[11px] font-medium uppercase tracking-[0.14em] text-ink/68 tabular-ledger sm:ml-auto">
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
            className="border-b border-ink/16 py-16 text-center"
          >
            <p className="font-serif text-3xl font-normal text-ink">
              No companions match those filters right now.
            </p>
            <p className="mt-2.5 text-sm text-ink/75">
              Reset your filters to view our full nursery catalogue, or explore upcoming litters.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Button type="button" variant="outline" onClick={resetAllFilters}>
                Reset Filters
              </Button>
              <Button asChild>
                <Link href="/upcoming-litters">Upcoming Litters</Link>
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={`${statusFilter}-${coatFilter}-${sexFilter}-${savedOnly}-${sortBy}-${safePage}-${pageSize}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.26, ease: APPLE_EASE }}
            className="space-y-16"
          >
            {/* Unboxed Editorial Featured Lookbook Spread (Page 1, Unfiltered) */}
            {featured ? (
              <article className="puppy-card-hover group grid items-center gap-10 border-b border-ink/15 pb-16 lg:grid-cols-12 lg:gap-14">
                <div className="relative overflow-hidden rounded-[3px] bg-cream-elevated ring-1 ring-ink/10 lg:col-span-6">
                  <Link
                    href={`/puppies/${featured.slug}`}
                    className="relative block overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-burnt-orange"
                  >
                    <EditorialPhoto
                      publicId={featured.primaryPhoto?.publicId}
                      altText={
                        featured.primaryPhoto?.altText ||
                        `${featured.name}, ${featured.coatColor} Chihuahua puppy`
                      }
                      aspectRatio="4:5"
                      width={900}
                      focalX={featured.primaryPhoto?.focalX ?? 0.5}
                      focalY={featured.primaryPhoto?.focalY ?? 0.4}
                      priority
                      isSample={featured.isSample}
                      imgClassName="puppy-card-photo"
                    />
                    <span
                      aria-hidden="true"
                      className="puppy-card-rule pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-burnt-orange"
                    />
                  </Link>
                  <div className="pointer-events-none absolute top-4 left-4">
                    <span className="inline-flex items-center gap-2 rounded-[2px] border border-ink/12 bg-cream/92 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink backdrop-blur-xs">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          (
                            FEATURED_STATUS_LABEL[featured.status] ??
                            FEATURED_STATUS_LABEL.available
                          ).dotClass
                        )}
                      />
                      {
                        (FEATURED_STATUS_LABEL[featured.status] ?? FEATURED_STATUS_LABEL.available)
                          .label
                      }
                    </span>
                  </div>
                  <div className="absolute top-3.5 right-3.5 z-10">
                    <SavePuppyButton slug={featured.slug} puppyName={featured.name} />
                  </div>
                </div>

                <div className="flex flex-col justify-between lg:col-span-6 lg:py-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-burnt-orange-text">
                      Featured Nursery Spotlight
                    </p>
                    <h2 className="mt-3 font-serif text-5xl leading-[1.02] font-normal tracking-[-0.02em] text-ink sm:text-6xl">
                      <Link
                        href={`/puppies/${featured.slug}`}
                        className="transition-colors hover:text-burnt-orange-text"
                      >
                        {featured.name}
                      </Link>
                    </h2>

                    <p className="mt-4 text-base tracking-[0.01em] text-ink/76">
                      <span className="capitalize">{featured.sex}</span>
                      <span aria-hidden="true" className="mx-2 text-ink/30">
                        &middot;
                      </span>
                      <span>{featured.coatType === "long" ? "Long Coat" : "Smooth Coat"}</span>
                      <span aria-hidden="true" className="mx-2 text-ink/30">
                        &middot;
                      </span>
                      <span>{featured.coatColor}</span>
                      {featured.ageWeeks != null && featured.ageWeeks > 0 ? (
                        <>
                          <span aria-hidden="true" className="mx-2 text-ink/30">
                            &middot;
                          </span>
                          <span>
                            {featured.ageWeeks} {featured.ageWeeks === 1 ? "week" : "weeks"}
                          </span>
                        </>
                      ) : null}
                    </p>

                    {featured.markings || featured.litterName ? (
                      <p className="mt-3 font-serif text-lg italic text-ink/68">
                        {featured.markings || featured.litterName}
                      </p>
                    ) : null}

                    <div className="mt-8 space-y-3 border-y border-ink/14 py-6 text-sm">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/60">
                          Stewardship
                        </span>
                        <span className="font-medium text-ink">
                          Home-raised · Licensed veterinary clearance
                        </span>
                      </div>
                      {featured.feeEnabled && featured.placementFeeCents !== null ? (
                        <div className="flex items-baseline justify-between gap-4 border-t border-ink/10 pt-3">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/60">
                            Placement Fee
                          </span>
                          <span className="font-serif text-3xl font-normal text-ink tabular-ledger">
                            {formatCurrencyCents(featured.placementFeeCents)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-5">
                    <Button asChild size="lg">
                      <Link href={`/puppies/${featured.slug}`}>
                        Open Full Dossier
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Link
                      href={`/apply?puppy=${featured.id}&name=${encodeURIComponent(featured.name)}`}
                      className="editorial-link inline-flex min-h-11 items-center text-xs font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:text-burnt-orange-text"
                    >
                      Inquire About {featured.name}
                    </Link>
                  </div>
                </div>
              </article>
            ) : null}

            {/* Fine-Art Editorial Gallery Grid */}
            {gridItems.length > 0 ? (
              <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-16">
                {gridItems.map((puppy, idx) => (
                  <PuppyCard
                    key={puppy.id}
                    puppy={puppy}
                    priority={safePage === 1 && !featured && idx < 3}
                  />
                ))}
              </div>
            ) : null}

            {/* Editorial Pagination & Ledger Footer */}
            <nav
              aria-label="Puppy catalogue pagination"
              className="flex flex-col gap-6 border-t border-ink/16 pt-8 md:flex-row md:items-center md:justify-between"
            >
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs tracking-[0.12em] uppercase text-ink/68 tabular-ledger">
                <span>
                  Showing{" "}
                  <strong className="font-semibold text-ink">
                    {showingFrom}–{showingTo}
                  </strong>{" "}
                  of <strong className="font-semibold text-ink">{filtered.length}</strong>{" "}
                  {filtered.length === 1 ? "companion" : "companions"}
                </span>

                {filtered.length > PAGE_SIZE_OPTIONS[0] ? (
                  <div className="flex items-center gap-1.5 border-l border-ink/16 pl-4">
                    <span className="text-[10px] text-ink/55">Per page</span>
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          setPageSize(size);
                          writeClientUrlPage(1);
                        }}
                        aria-pressed={pageSize === size}
                        className={cn(
                          "min-h-8 min-w-8 rounded-[2px] px-2 text-xs font-semibold transition-colors",
                          pageSize === size
                            ? "bg-ink text-cream"
                            : "text-ink/65 hover:text-burnt-orange-text"
                        )}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {totalPages > 1 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => goToPage(safePage - 1)}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-ink/20 px-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burnt-orange disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-ink/20 disabled:hover:bg-transparent disabled:hover:text-ink"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {paginationTokens.map((token, idx) =>
                      token === "ellipsis" ? (
                        <span
                          key={`ellipsis-${idx}`}
                          aria-hidden="true"
                          className="px-2 text-sm text-ink/45"
                        >
                          &hellip;
                        </span>
                      ) : (
                        <button
                          key={token}
                          type="button"
                          onClick={() => goToPage(token)}
                          aria-current={token === safePage ? "page" : undefined}
                          className={cn(
                            "relative inline-flex h-11 min-w-11 items-center justify-center rounded-[2px] px-3 text-xs font-semibold tabular-ledger transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burnt-orange",
                            token === safePage
                              ? "bg-ink text-cream"
                              : "border border-transparent text-ink/75 hover:border-ink/20 hover:text-ink"
                          )}
                        >
                          {token}
                          {token === safePage ? (
                            <span
                              aria-hidden="true"
                              className="absolute inset-x-2.5 bottom-1.5 h-[2px] bg-burnt-orange"
                            />
                          ) : null}
                        </button>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => goToPage(safePage + 1)}
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-ink/20 px-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burnt-orange disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-ink/20 disabled:hover:bg-transparent disabled:hover:text-ink"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink/50 tabular-ledger">
                  Page 1 of 1
                </span>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
