"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, ChevronDown, Bookmark } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { ScrollProgressBar } from "@/components/motion/ScrollStory";
import { APPLE_EASE, SILK_EASE } from "@/lib/motion";
import { useSavedPuppies } from "@/lib/saved-puppies";
import { cn } from "@/lib/utils";

type NavItem =
  | { kind: "link"; id: string; href: string; label: string }
  | { kind: "program"; id: "program"; label: string };

const DESKTOP_NAV: NavItem[] = [
  { kind: "link", id: "/puppies", href: "/puppies", label: "Puppies" },
  { kind: "link", id: "/parents", href: "/parents", label: "Parents" },
  { kind: "link", id: "/upcoming-litters", href: "/upcoming-litters", label: "Litters" },
  { kind: "program", id: "program", label: "Program" },
  { kind: "link", id: "/placement-process", href: "/placement-process", label: "Process" },
  { kind: "link", id: "/faq", href: "/faq", label: "FAQ" },
];

const PROGRAM_MENU = [
  {
    href: "/breeding-philosophy",
    label: "Breeding Philosophy",
    summary: "Home-raised structure, honest sizing, and lifetime stewardship.",
  },
  {
    href: "/health-standards",
    label: "Health & Veterinary Standards",
    summary: "Documented cardiac, patellar, ophthalmic, and DNA protocols.",
  },
  {
    href: "/puppy-development",
    label: "Puppy Development",
    summary: "Twelve weeks of calm neonatal care and gentle early socialization.",
  },
  {
    href: "/family-experiences",
    label: "Family Experiences",
    summary: "Verified notes from families welcoming a Chichilicious companion.",
  },
];

const MOBILE_PRIMARY_LINKS = [
  { href: "/puppies", label: "Available Puppies", note: "Live ledger", highlight: true },
  { href: "/parents", label: "Meet the Parents", note: "Clearances & lineage", highlight: false },
  {
    href: "/upcoming-litters",
    label: "Upcoming Litters",
    note: "Seasonal waitlist",
    highlight: false,
  },
  {
    href: "/placement-process",
    label: "Placement & Fees",
    note: "Transparent terms",
    highlight: false,
  },
];

const MOBILE_UTILITY_LINKS = [
  { href: "/", label: "Home" },
  { href: "/faq", label: "FAQ" },
  { href: "/apply", label: "Contact" },
];

const SPRING_PILL = {
  type: "spring" as const,
  stiffness: 440,
  damping: 35,
  mass: 0.78,
};

export function SiteHeader({ businessName = "Chichilicious Puppies" }: { businessName?: string }) {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const { count: savedCount } = useSavedPuppies();

  const [mobileOpenPath, setMobileOpenPath] = React.useState<string | null>(null);
  const [mobileProgramOpen, setMobileProgramOpen] = React.useState(false);
  const [programPinnedPath, setProgramPinnedPath] = React.useState<string | null>(null);
  const [programHovered, setProgramHovered] = React.useState(false);
  const [hoveredNavId, setHoveredNavId] = React.useState<string | null>(null);
  const [scrolled, setScrolled] = React.useState(false);

  const headerShellRef = React.useRef<HTMLDivElement | null>(null);
  const menuTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const firstMobileLinkRef = React.useRef<HTMLAnchorElement | null>(null);
  const hoverCloseTimer = React.useRef<number | null>(null);

  const mobileOpen = mobileOpenPath === pathname;
  const programPinned = programPinnedPath === pathname;
  const programOpen = programPinned || programHovered;

  const programActive = PROGRAM_MENU.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  const activeNavId = React.useMemo(() => {
    if (programActive) return "program";
    const found = DESKTOP_NAV.find(
      (item) =>
        item.kind === "link" && (pathname === item.href || pathname.startsWith(`${item.href}/`))
    );
    return found ? found.id : null;
  }, [pathname, programActive]);

  const visualPillId = hoveredNavId ?? (programOpen ? "program" : activeNavId);

  const openProgramHover = () => {
    if (hoverCloseTimer.current) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
    setProgramHovered(true);
    setHoveredNavId("program");
  };

  const scheduleProgramHoverClose = () => {
    if (hoverCloseTimer.current) window.clearTimeout(hoverCloseTimer.current);
    hoverCloseTimer.current = window.setTimeout(() => {
      setProgramHovered(false);
      setHoveredNavId(null);
    }, 140);
  };

  const closeAllDesktopMenus = React.useCallback(() => {
    setProgramPinnedPath(null);
    setProgramHovered(false);
    setHoveredNavId(null);
  }, []);

  // Scroll threshold for Apple floating-capsule morph
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock background scroll cleanly when full-screen mobile curtain is open
  React.useEffect(() => {
    if (!mobileOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const timer = window.setTimeout(() => {
      firstMobileLinkRef.current?.focus({ preventScroll: true });
    }, 100);

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [mobileOpen]);

  const closeMobileMenu = React.useCallback((restoreFocus = false) => {
    setMobileOpenPath(null);
    setMobileProgramOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        menuTriggerRef.current?.focus({ preventScroll: true });
      });
    }
  }, []);

  // Escape & outside-click handling
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (mobileOpen) closeMobileMenu(true);
        if (programOpen) closeAllDesktopMenus();
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (headerShellRef.current && !headerShellRef.current.contains(e.target as Node)) {
        closeAllDesktopMenus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
      if (hoverCloseTimer.current) window.clearTimeout(hoverCloseTimer.current);
    };
  }, [mobileOpen, programOpen, closeMobileMenu, closeAllDesktopMenus]);

  return (
    <>
      {/* Slim Top Announcement Ribbon */}
      <div className="bg-ink text-cream">
        <div className="mx-auto flex max-w-[88rem] items-center justify-center gap-2.5 px-4 py-2 text-center text-xs sm:px-8">
          <span className="inline-flex shrink-0 items-center rounded-full bg-cream/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream">
            Live
          </span>
          <Link
            href="/puppies"
            className="inline-flex items-center gap-1.5 truncate text-cream/90 transition-colors hover:text-cream"
          >
            <span className="truncate">
              Small-litter home-raised American Chihuahuas &middot; Explore live nursery
              availability &amp; seasonal waitlist
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-burnt-orange" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Sticky Apple Floating-Capsule Header Shell */}
      <div
        ref={headerShellRef}
        className={cn(
          "sticky top-0 z-40 transition-[padding] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled ? "px-3 pt-2.5 sm:px-6 lg:px-8" : "px-0 pt-0"
        )}
      >
        <header
          className={cn(
            "relative mx-auto transition-[max-width,height,border-radius,background-color,border-color,box-shadow] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]",
            scrolled
              ? "glass-apple max-w-[78rem] rounded-full border border-ink/12 shadow-[0_20px_50px_-24px_rgba(17,17,17,0.3)]"
              : "max-w-full rounded-none border-b border-ink/8 bg-cream/95 backdrop-blur-md"
          )}
        >
          <div
            className={cn(
              "mx-auto grid grid-cols-[1fr_auto] items-center gap-4 transition-[height,padding] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-cols-[1fr_auto_1fr]",
              scrolled
                ? "h-[56px] max-w-[78rem] px-3.5 sm:px-5 lg:px-6"
                : "h-[68px] max-w-[88rem] px-5 sm:px-8 lg:px-12"
            )}
          >
            {/* Left Zone: Brand Monogram */}
            <div className="flex items-center justify-start">
              <Link
                href="/"
                onClick={() => {
                  setMobileOpenPath(null);
                  closeAllDesktopMenus();
                }}
                className="group relative z-[60] inline-flex shrink-0 items-center whitespace-nowrap text-ink transition-opacity duration-200 hover:opacity-80"
              >
                <BrandLogo
                  businessName={businessName}
                  variant="light"
                  size={scrolled ? "sm" : "md"}
                />
              </Link>
            </div>

            {/* Center Zone (Desktop lg+): Mathematically Centered Apple Magnetic Pill Rail */}
            <nav
              aria-label="Primary navigation"
              onMouseLeave={() => {
                setHoveredNavId(null);
                if (programHovered) scheduleProgramHoverClose();
              }}
              className="hidden items-center gap-0.5 rounded-full border border-ink/[0.07] bg-ink/[0.04] p-1 lg:inline-flex"
            >
              {DESKTOP_NAV.map((item) => {
                const isPillTarget = visualPillId === item.id;
                const isActive = activeNavId === item.id;

                if (item.kind === "program") {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={openProgramHover}
                      onFocus={openProgramHover}
                      onClick={() => {
                        if (programPinned) {
                          closeAllDesktopMenus();
                        } else {
                          setProgramPinnedPath(pathname);
                          setHoveredNavId("program");
                        }
                      }}
                      aria-expanded={programOpen}
                      aria-haspopup="menu"
                      className={cn(
                        "relative inline-flex h-9 items-center gap-1 rounded-full px-4 text-[13.5px] font-medium transition-colors duration-200",
                        isPillTarget || isActive ? "text-ink" : "text-ink/70 hover:text-ink"
                      )}
                    >
                      {isPillTarget ? (
                        <motion.span
                          layoutId={prefersReduced ? undefined : "apple-nav-pill"}
                          transition={SPRING_PILL}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-white shadow-[0_2px_10px_-3px_rgba(17,17,17,0.16)]"
                        />
                      ) : null}
                      <span className="relative z-10">{item.label}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "relative z-10 h-3.5 w-3.5 transition-transform duration-240 ease-[cubic-bezier(0.22,1,0.36,1)]",
                          programOpen ? "rotate-180 text-burnt-orange" : "text-ink/55"
                        )}
                      />
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onMouseEnter={() => {
                      setHoveredNavId(item.id);
                      if (programHovered) setProgramHovered(false);
                    }}
                    onFocus={() => setHoveredNavId(item.id)}
                    onClick={closeAllDesktopMenus}
                    className={cn(
                      "relative inline-flex h-9 items-center rounded-full px-4 text-[13.5px] font-medium transition-colors duration-200",
                      isPillTarget || isActive ? "text-ink" : "text-ink/70 hover:text-ink"
                    )}
                  >
                    {isPillTarget ? (
                      <motion.span
                        layoutId={prefersReduced ? undefined : "apple-nav-pill"}
                        transition={SPRING_PILL}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-white shadow-[0_2px_10px_-3px_rgba(17,17,17,0.16)]"
                      />
                    ) : null}
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Right Zone: Desktop Actions OR Mobile Quick Pill + Apple Tactile Trigger */}
            <div className="flex items-center justify-end gap-2.5 sm:gap-3.5">
              {/* Saved Shortlist Badge (shared desktop & mobile) */}
              {savedCount > 0 ? (
                <Link
                  href="/puppies"
                  aria-label={`${savedCount} saved ${savedCount === 1 ? "puppy" : "puppies"} in your shortlist`}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-ink/14 bg-white/85 px-3 text-xs font-semibold text-ink shadow-2xs transition-colors hover:border-burnt-orange hover:text-burnt-orange-text"
                >
                  <Bookmark
                    className="h-3.5 w-3.5 fill-burnt-orange text-burnt-orange"
                    aria-hidden="true"
                  />
                  <span className="tabular-ledger">{savedCount}</span>
                </Link>
              ) : null}

              {/* Desktop Right CTAs */}
              <div className="hidden items-center gap-3.5 lg:flex">
                <Link
                  href="/apply"
                  onClick={closeAllDesktopMenus}
                  className="rounded-full px-3 py-1.5 text-[13.5px] font-medium text-ink/75 transition-colors hover:bg-ink/5 hover:text-ink"
                >
                  Inquire
                </Link>
                <Button
                  asChild
                  variant="ink"
                  size="sm"
                  className={cn(
                    "shrink-0 whitespace-nowrap transition-[height,padding] duration-300",
                    scrolled ? "min-h-9 px-4 text-[12.5px]" : "min-h-10 px-5 text-[13px]"
                  )}
                >
                  <Link href="/puppies" onClick={closeAllDesktopMenus}>
                    Meet puppies
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>

              {/* Mobile Quick Action Pill + Tactile Apple 2-Line Hamburger -> X Trigger */}
              <div className="flex items-center gap-2 lg:hidden">
                <Link
                  href="/puppies"
                  onClick={() => setMobileOpenPath(null)}
                  className="inline-flex h-9 items-center rounded-full bg-ink px-3.5 text-xs font-medium text-cream transition-colors hover:bg-burnt-orange hover:text-ink"
                >
                  Puppies
                </Link>

                <button
                  ref={menuTriggerRef}
                  type="button"
                  onClick={() =>
                    mobileOpen ? closeMobileMenu(false) : setMobileOpenPath(pathname)
                  }
                  aria-expanded={mobileOpen}
                  aria-controls="apple-mobile-curtain"
                  aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
                  className="relative z-[60] inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-ink/8 active:scale-95"
                >
                  <span className="relative flex h-4 w-[18px] flex-col items-center justify-center">
                    <motion.span
                      aria-hidden="true"
                      animate={mobileOpen ? { y: 0, rotate: 45 } : { y: -3.5, rotate: 0 }}
                      transition={prefersReduced ? { duration: 0.1 } : SPRING_PILL}
                      className="absolute block h-[1.6px] w-[18px] rounded-full bg-current"
                    />
                    <motion.span
                      aria-hidden="true"
                      animate={mobileOpen ? { y: 0, rotate: -45 } : { y: 3.5, rotate: 0 }}
                      transition={prefersReduced ? { duration: 0.1 } : SPRING_PILL}
                      className="absolute block h-[1.6px] w-[18px] rounded-full bg-current"
                    />
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Hairline scroll-progress bar when docked at top */}
          {!scrolled ? <ScrollProgressBar /> : null}
        </header>

        {/* DESKTOP APPLE-STYLE FLOATING FROSTED MEGA-CURTAIN FOR "PROGRAM" */}
        <AnimatePresence>
          {programOpen ? (
            <>
              {/* Subtle ambient backdrop blur scrim */}
              <motion.div
                key="program-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: APPLE_EASE }}
                aria-hidden="true"
                onClick={closeAllDesktopMenus}
                className="fixed inset-x-0 top-[76px] bottom-0 z-30 hidden bg-ink/18 backdrop-blur-[4px] lg:block"
              />

              {/* Centered Frosted Editorial Glass Sheet */}
              <motion.div
                key="program-sheet"
                role="menu"
                aria-label="Program pages"
                onMouseEnter={openProgramHover}
                onMouseLeave={scheduleProgramHoverClose}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
                transition={{ duration: 0.28, ease: SILK_EASE }}
                className="glass-apple-sheet absolute inset-x-6 top-full z-50 mx-auto mt-3 hidden max-w-[60rem] overflow-hidden rounded-[28px] border border-ink/12 p-5 shadow-[0_34px_80px_-28px_rgba(17,17,17,0.34)] lg:block"
              >
                <div className="grid grid-cols-12 gap-6">
                  {/* Left 7 Cols: Editorial Program Navigation Grid */}
                  <div className="col-span-7 flex flex-col justify-between">
                    <div>
                      <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/55">
                        Inside Chichilicious
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-1">
                        {PROGRAM_MENU.map((sub, i) => {
                          const subActive = pathname === sub.href;
                          return (
                            <motion.div
                              key={sub.href}
                              initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: 0.24,
                                delay: prefersReduced ? 0 : i * 0.035,
                                ease: APPLE_EASE,
                              }}
                            >
                              <Link
                                href={sub.href}
                                role="menuitem"
                                onClick={closeAllDesktopMenus}
                                className={cn(
                                  "group flex items-start justify-between gap-4 rounded-2xl px-3.5 py-3 transition-colors duration-180",
                                  subActive ? "bg-white shadow-2xs" : "hover:bg-white/80"
                                )}
                              >
                                <div>
                                  <p
                                    className={cn(
                                      "font-sans text-[15px] font-semibold tracking-tight transition-colors group-hover:text-burnt-orange-text",
                                      subActive ? "text-burnt-orange-text" : "text-ink"
                                    )}
                                  >
                                    {sub.label}
                                  </p>
                                  <p className="mt-0.5 text-xs leading-relaxed text-ink/68">
                                    {sub.summary}
                                  </p>
                                </div>
                                <ArrowUpRight
                                  aria-hidden="true"
                                  className="mt-1 h-4 w-4 shrink-0 text-ink/35 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-burnt-orange-text"
                                />
                              </Link>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right 5 Cols: Featured Photographic Vignette */}
                  <div className="col-span-5">
                    <Link
                      href="/puppies"
                      onClick={closeAllDesktopMenus}
                      className="group relative flex h-full min-h-[248px] flex-col justify-end overflow-hidden rounded-[20px] border border-ink/10 bg-ink p-5 text-cream"
                    >
                      <Image
                        src="/images/editorial/philosophy-home.jpg"
                        alt="Long-coat cream Chihuahua resting peacefully inside a sunlit home living room"
                        fill
                        sizes="360px"
                        className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent"
                      />
                      <div className="relative z-10 space-y-1.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-cream/18 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream backdrop-blur-md">
                          <span className="h-1.5 w-1.5 rounded-full bg-burnt-orange" />
                          12 Weeks Home-Raised
                        </span>
                        <p className="font-serif text-2xl leading-tight font-normal text-cream">
                          Quiet stewardship, <span className="italic">transparent records.</span>
                        </p>
                        <p className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-burnt-orange">
                          Explore available puppies
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </p>
                      </div>
                    </Link>
                  </div>
                </div>
              </motion.div>
            </>
          ) : null}
        </AnimatePresence>
      </div>

      {/* APPLE-INSPIRED FULL-VIEWPORT MOBILE FROSTED CURTAIN NAVIGATION */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            id="apple-mobile-curtain"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.99 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.99 }}
            transition={{ duration: prefersReduced ? 0.16 : 0.34, ease: SILK_EASE }}
            className="glass-apple-sheet fixed inset-0 z-50 flex h-dvh flex-col transform-gpu lg:hidden"
          >
            {/* Top Curtain Bar matching Brand + Tactile Close */}
            <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-ink/10 px-5 sm:px-8">
              <Link
                href="/"
                onClick={() => closeMobileMenu(false)}
                className="inline-flex items-center text-ink"
              >
                <BrandLogo businessName={businessName} variant="light" size="sm" />
              </Link>
              <button
                type="button"
                onClick={() => closeMobileMenu(true)}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-ink/8 text-ink transition-colors hover:bg-ink/14 active:scale-95"
              >
                <span className="relative flex h-4 w-[18px] items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="absolute block h-[1.6px] w-[18px] rotate-45 rounded-full bg-current"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute block h-[1.6px] w-[18px] -rotate-45 rounded-full bg-current"
                  />
                </span>
              </button>
            </div>

            {/* Scrollable Structured Editorial Body */}
            <div className="flex flex-1 flex-col justify-between overflow-y-auto px-5 pt-6 pb-8 sm:px-8">
              <div className="space-y-6">
                {/* Primary Large Apple-Scale Destinations */}
                <nav aria-label="Primary mobile destinations">
                  <ul className="space-y-1">
                    {MOBILE_PRIMARY_LINKS.map((item, idx) => {
                      const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                      return (
                        <motion.li
                          key={item.href}
                          initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.36,
                            delay: prefersReduced ? 0 : 0.08 + idx * 0.045,
                            ease: SILK_EASE,
                          }}
                        >
                          <Link
                            ref={idx === 0 ? firstMobileLinkRef : undefined}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            onClick={() => closeMobileMenu(false)}
                            className={cn(
                              "group flex items-baseline justify-between gap-4 rounded-2xl px-3 py-3 transition-colors duration-200",
                              active
                                ? "bg-white/90 text-burnt-orange-text shadow-2xs"
                                : "text-ink hover:bg-white/65"
                            )}
                          >
                            <span className="flex items-center gap-2.5 font-sans text-[25px] leading-tight font-bold tracking-[-0.035em] sm:text-[28px]">
                              {item.highlight ? (
                                <span
                                  aria-hidden="true"
                                  className="h-2.5 w-2.5 shrink-0 rounded-full bg-burnt-orange"
                                />
                              ) : null}
                              <span>{item.label}</span>
                            </span>
                            <span className="flex items-center gap-1.5 text-xs font-medium text-ink/55">
                              <span>{item.note}</span>
                              <ArrowUpRight
                                className="h-4 w-4 text-ink/45 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-burnt-orange-text"
                                aria-hidden="true"
                              />
                            </span>
                          </Link>
                        </motion.li>
                      );
                    })}
                  </ul>
                </nav>

                {/* Expandable Apple Sub-Drawer: Our Program */}
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, delay: prefersReduced ? 0 : 0.26, ease: SILK_EASE }}
                  className="overflow-hidden rounded-2xl border border-ink/10 bg-white/75"
                >
                  <button
                    type="button"
                    onClick={() => setMobileProgramOpen((v) => !v)}
                    aria-expanded={mobileProgramOpen}
                    className="flex min-h-14 w-full items-center justify-between px-4 py-3 text-left"
                  >
                    <div>
                      <p className="font-sans text-[17px] font-semibold tracking-tight text-ink">
                        Our Program
                      </p>
                      <p className="text-xs text-ink/60">
                        Philosophy, health standards, development &amp; stories
                      </p>
                    </div>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "h-4.5 w-4.5 shrink-0 text-ink/65 transition-transform duration-260 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        mobileProgramOpen ? "rotate-180 text-burnt-orange" : ""
                      )}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {mobileProgramOpen ? (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: APPLE_EASE }}
                        className="overflow-hidden"
                      >
                        <ul className="divide-y divide-ink/8 border-t border-ink/10 px-2 py-1.5">
                          {PROGRAM_MENU.map((sub) => {
                            const subActive = pathname === sub.href;
                            return (
                              <li key={sub.href}>
                                <Link
                                  href={sub.href}
                                  onClick={() => closeMobileMenu(false)}
                                  className={cn(
                                    "flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                                    subActive
                                      ? "bg-cream text-burnt-orange-text"
                                      : "text-ink/85 hover:bg-cream/80"
                                  )}
                                >
                                  <span>{sub.label}</span>
                                  <ArrowRight
                                    className="h-3.5 w-3.5 text-ink/45"
                                    aria-hidden="true"
                                  />
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </motion.div>

                {/* Compact Featured Nursery Card */}
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, delay: prefersReduced ? 0 : 0.31, ease: SILK_EASE }}
                >
                  <Link
                    href="/apply"
                    onClick={() => closeMobileMenu(false)}
                    className="flex items-center gap-3.5 rounded-2xl border border-ink/10 bg-white/85 p-3 shadow-2xs transition-colors hover:border-ink/25"
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-cream-subtle">
                      <Image
                        src="/images/editorial/hero-cuddle.jpg"
                        alt="Chihuahua resting on oatmeal cashmere"
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-ink">
                        Personal breeder conversation first
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-ink/65">
                        Ask questions or join our seasonal waitlist
                      </p>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-burnt-orange-text"
                      aria-hidden="true"
                    />
                  </Link>
                </motion.div>

                {/* Quiet Utility Links Row */}
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: prefersReduced ? 0 : 0.35 }}
                  className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-xs font-medium text-ink/68"
                >
                  {MOBILE_UTILITY_LINKS.map((u) => (
                    <Link
                      key={u.href}
                      href={u.href}
                      onClick={() => closeMobileMenu(false)}
                      className="py-1 transition-colors hover:text-ink"
                    >
                      {u.label}
                    </Link>
                  ))}
                </motion.div>
              </div>

              {/* Anchored Bottom Action Pill Dock */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: prefersReduced ? 0 : 0.34, ease: SILK_EASE }}
                className="mt-8 grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2"
              >
                <Button asChild size="lg" className="w-full">
                  <Link href="/puppies" onClick={() => closeMobileMenu(false)}>
                    Meet our puppies
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="w-full bg-white/90">
                  <Link href="/apply" onClick={() => closeMobileMenu(false)}>
                    Start an inquiry
                  </Link>
                </Button>
              </motion.div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
