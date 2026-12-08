import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Play, ShieldCheck } from "lucide-react";
import {
  EditorialReveal,
  EditorialImageReveal,
  EditorialRule,
  LineMaskHeading,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/EditorialMotion";
import {
  DevelopmentScrollStory,
  ScrollParallaxFrame,
  type DevelopmentChapter,
} from "@/components/motion/ScrollStory";
import { Button } from "@/components/ui/Button";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { HeroPortraitShowcase } from "@/components/public/HeroPortraitShowcase";
import { PuppyCard } from "@/components/public/PuppyCard";
import { WaitlistForm } from "@/components/public/WaitlistForm";
import { InquiryForm } from "@/components/public/InquiryForm";
import { getSiteSettings, getApprovedTestimonials } from "@/features/site/service";
import { getPublicPuppies } from "@/features/puppies/service";
import { getPublicParents, getPublicUpcomingLitters } from "@/features/parents/service";
import { formatDisplayDate } from "@/lib/utils";
import { buildHomeJsonLdGraph, buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Chichilicious Puppies — Thoughtfully Raised American Chihuahuas",
  description:
    "Discover home-raised American Chihuahua puppies from Chichilicious Puppies—documented veterinary screening, gentle early socialization, smooth & long coat companions, and lifelong breeder guidance.",
  path: "/",
});

const PHILOSOPHY_PRINCIPLES = [
  {
    title: "Raised Inside Everyday Family Rooms",
    body: "Puppies grow up amid warm natural light, household rhythms, and calm human conversation—never in detached kennel runs.",
  },
  {
    title: "Sound Structure Over Size Extremes",
    body: "We never market 'teacup,' 'micro,' or 'pocket' labels. Every pairing favors sturdy bone, balanced expression, and honest adult weight expectations.",
  },
  {
    title: "Veterinary Transparency First",
    body: "Every puppy departs with a licensed veterinary wellness certificate, documented immunization record, microchip, and plain-language health guarantee.",
  },
  {
    title: "An Unconditional Lifetime Safety Net",
    body: "If a family's circumstances ever shift during a dog's life, we welcome our Chihuahuas back home or guide a safe transition directly.",
  },
];

const DEVELOPMENT_CHAPTERS: DevelopmentChapter[] = [
  {
    weeks: "Weeks 1 – 2",
    title: "Quiet Neonatal Stewardship",
    body: "Temperature-regulated nursery calm, twice-daily gram weight logs, and unhurried maternal bonding during the most delicate fortnight of life.",
    caption: "Warmth, maternal bonding, and quiet twice-daily gram weight checks.",
    focalY: 0.5,
    editorialSrc: "/images/editorial/nursery-basket.jpg",
    altText:
      "Two young Chihuahua littermates sleeping peacefully together in a woven seagrass basket lined with unbleached linen",
  },
  {
    weeks: "Weeks 3 – 5",
    title: "Sensory Awakening & Gentle Touch",
    body: "As eyes open, puppies meet natural linen and wood surfaces, quiet household acoustics, and calm, respectful daily handling.",
    caption: "First sight, natural linen textures, and gentle daily handling in quiet daylight.",
    focalY: 0.48,
    editorialSrc: "/images/editorial/development-care.jpg",
    altText:
      "Gentle hands in a cream knit sweater cradling a calm cream Chihuahua puppy against oatmeal linen by a sunlit window",
  },
  {
    weeks: "Weeks 6 – 8",
    title: "Social Confidence & Early Habits",
    body: "Small-breed starter nutrition alongside mother, supervised exploration, early crate comfort, and gentle grooming introductions.",
    caption: "Early crate comfort, confident room exploration, and calm grooming habits.",
    focalY: 0.46,
    editorialSrc: "/images/editorial/hero-cuddle.jpg",
    altText:
      "Small fawn-and-white smooth-coat Chihuahua resting calmly on a folded oatmeal cashmere throw in morning light",
  },
  {
    weeks: "Weeks 9 – 12",
    title: "Veterinary Clearance & Matching",
    body: "Comprehensive veterinary examination, age-appropriate vaccinations, microchipping, and calm temperament matching before going home.",
    caption: "Licensed veterinary clearance, microchipping, and thoughtful family matching.",
    focalY: 0.45,
    editorialSrc: "/images/editorial/vet-stewardship.jpg",
    altText:
      "Gentle veterinary auscultation check on a calm fawn smooth-coat Chihuahua seated on a folded cream towel",
  },
];

const PLACEMENT_STEPS = [
  {
    title: "Apply",
    body: "Introduce your household, schedule, and hopes through our inquiry or family application. No deposit is ever requested upfront.",
  },
  {
    title: "Conversation",
    body: "We speak personally by phone or video to explore temperament fit, answer every question, and introduce our program transparently.",
  },
  {
    title: "Reserve",
    body: "Upon approval and mutual match, review our written placement agreement and health guarantee in full before sending a deposit.",
  },
  {
    title: "Go Home",
    body: "Follow weekly weights and portraits until veterinary clearance, then arrange pickup, private ground courier, or in-cabin flight escort.",
  },
];

const HEALTH_PROTOCOLS = [
  {
    title: "Cardiac Auscultation",
    detail:
      "Licensed veterinary heart evaluation screening for murmur-free breeding soundness prior to any planned pairing.",
  },
  {
    title: "Patellar Luxation Grading",
    detail:
      "Orthopedic knee soundness assessment protecting lifelong comfort and agile movement in toy-breed companions.",
  },
  {
    title: "Ophthalmic Examination",
    detail:
      "Routine ocular screening safeguarding eye clarity and monitoring inherited conditions across generations.",
  },
  {
    title: "Breed-Relevant DNA Panels",
    detail:
      "Comprehensive genetic screening guiding low-risk pairings; individual parent certificates publish strictly when verified on file.",
  },
];

export default async function HomePage() {
  const [settings, { puppies, lastUpdated }, parents, upcomingLitters, testimonials] =
    await Promise.all([
      getSiteSettings(),
      getPublicPuppies({ statuses: ["available", "reserved", "placed"] }),
      getPublicParents(),
      getPublicUpcomingLitters(),
      getApprovedTestimonials(),
    ]);

  const availablePuppies = puppies.filter((p) => p.status === "available");
  const reservedCount = puppies.filter((p) => p.status === "reserved").length;

  const homeJsonLd = buildHomeJsonLdGraph(settings);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />

      {/* =================================================================== */}
      {/* 1. MESA-INSPIRED SPLIT EDITORIAL HERO                               */}
      {/* =================================================================== */}
      <section className="relative overflow-hidden bg-cream">
        <div className="mx-auto max-w-[88rem] px-5 pt-10 pb-10 sm:px-8 sm:pt-14 lg:px-12 lg:pt-16 lg:pb-14">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left 6-Column Typographic Hero Statement */}
            <div className="relative z-10 lg:col-span-6 lg:pr-4">
              <div
                className="hero-stagger-reveal inline-flex items-center gap-2 rounded-full border border-ink/12 bg-white/75 px-3.5 py-1.5 text-xs font-medium text-ink/80 shadow-xs"
                style={{ animationDelay: "30ms" }}
              >
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-burnt-orange" />
                <span>
                  {settings.businessName} &middot; {settings.tagline}
                </span>
              </div>

              {/* Signature Mixed Bold Sans + Italic Serif Headline + Hand-Drawn Burnt Orange Underline */}
              <h1
                className="hero-stagger-reveal mt-7 font-sans text-[clamp(2.7rem,1.95rem+3.1vw,4.65rem)] leading-[1.03] font-bold tracking-[-0.042em] text-ink"
                style={{ animationDelay: "90ms" }}
              >
                A little companion
                <br />
                that{" "}
                <span className="relative inline-block font-serif font-normal italic tracking-[-0.015em] text-ink">
                  never leaves your side.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 340 20"
                    fill="none"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute -bottom-2.5 left-0 h-[14px] w-full overflow-visible sm:-bottom-3 sm:h-[16px]"
                  >
                    <path
                      d="M3 13.5C78 5.2 198 3.2 337 11.2"
                      stroke="var(--color-burnt-orange)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      className="hero-brush-draw"
                    />
                  </svg>
                </span>
              </h1>

              <p
                className="hero-stagger-reveal mt-7 max-w-[46ch] text-[17px] leading-[1.62] text-ink/76 sm:text-[18px]"
                style={{ animationDelay: "180ms" }}
              >
                Raised inside calm family rooms with documented veterinary screening, twelve weeks
                of gentle early socialization, and personal breeder guidance for life.
              </p>

              {/* Mesa-Inspired Pill Primary CTA + Minimal Circular Secondary Action */}
              <div
                className="hero-stagger-reveal mt-8 flex flex-wrap items-center gap-4 sm:gap-6"
                style={{ animationDelay: "260ms" }}
              >
                <Button asChild size="lg" className="px-7">
                  <Link href="/puppies">
                    Meet our puppies
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>

                <Link
                  href="/breeding-philosophy"
                  className="group inline-flex min-h-12 items-center gap-3 text-sm font-medium text-ink transition-colors hover:text-burnt-orange-text"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink/22 bg-white/85 text-ink shadow-xs transition-all duration-220 group-hover:scale-105 group-hover:border-burnt-orange group-hover:text-burnt-orange-text">
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  </span>
                  <span>See how we raise them</span>
                </Link>
              </div>

              {/* Honest Overlapping Portrait Stack + Authentic Breeding Credentials */}
              <div
                className="hero-stagger-reveal mt-9 flex flex-wrap items-center gap-4"
                style={{ animationDelay: "340ms" }}
              >
                <div className="flex -space-x-2.5">
                  {[
                    {
                      src: "/images/editorial/hero-chihuahua.jpg",
                      alt: "Smooth-coat fawn Chihuahua portrait",
                    },
                    {
                      src: "/images/editorial/hero-longcoat.jpg",
                      alt: "Long-coat cream Chihuahua portrait",
                    },
                    {
                      src: "/images/editorial/hero-cuddle.jpg",
                      alt: "Fawn and white Chihuahua resting on cashmere",
                    },
                  ].map((avatar) => (
                    <div
                      key={avatar.src}
                      className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-cream bg-cream-subtle shadow-xs"
                    >
                      <Image
                        src={avatar.src}
                        alt={avatar.alt}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>

                <div className="text-xs leading-snug">
                  <p className="flex items-center gap-1.5 font-semibold text-ink">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-burnt-orange-text"
                      aria-hidden="true"
                    />
                    <span>Small-litter home stewardship</span>
                  </p>
                  <p className="mt-0.5 text-ink/70">
                    Health-screened parents &middot; Written guarantee &middot;{" "}
                    {settings.responseTime}
                  </p>
                </div>
              </div>
            </div>

            {/* Right 6-Column Signature Framed Showcase with Offset Burnt Orange Block & Live Care Cards */}
            <div className="hero-stagger-reveal lg:col-span-6" style={{ animationDelay: "140ms" }}>
              <HeroPortraitShowcase
                customPublicId={settings.heroMedia?.publicId}
                customAlt={settings.heroMedia?.altText}
                customCredit={settings.heroMedia?.credit || settings.heroPhotoCredit}
                customFocalX={settings.heroMedia?.focalX}
                customFocalY={settings.heroMedia?.focalY}
                locationBadge={settings.locationDisplay}
                availableCount={availablePuppies.length}
              />
            </div>
          </div>

          {/* Bottom-of-Fold Quiet Typographic Trust & Standards Strip (Mesa Editorial Rhythm) */}
          <div
            className="hero-stagger-reveal mt-12 border-t border-ink/12 pt-7 sm:mt-16"
            style={{ animationDelay: "420ms" }}
          >
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <p className="max-w-[14rem] text-xs leading-snug font-medium text-ink/60">
                Foundational standards honored in every litter
              </p>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-3 text-ink/55 sm:grid-cols-3 lg:flex lg:flex-1 lg:items-center lg:justify-between lg:pl-8">
                <li className="font-serif text-xl italic tracking-tight">Home-Raised</li>
                <li className="font-sans text-xs font-bold uppercase tracking-[0.22em]">
                  CARDIAC &amp; PATELLA
                </li>
                <li className="font-sans text-lg font-semibold tracking-[-0.03em]">
                  12-Week Nursery<span className="text-burnt-orange">.</span>
                </li>
                <li className="font-sans text-lg font-light tracking-[0.04em]">akc heritage</li>
                <li className="font-serif text-xl font-medium tracking-tight">
                  Lifetime Safety Net
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. LIVE AVAILABILITY LEDGER (Immediately After Hero)                */}
      {/* =================================================================== */}
      <EditorialReveal id="available-puppies" className="bg-cream py-20 sm:py-28">
        <div className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-12">
          {/* Live Nursery Status Ledger Bar */}
          <div className="flex flex-col gap-5 rounded-2xl border border-ink/10 bg-white px-6 py-4.5 shadow-[0_12px_32px_-24px_rgba(17,17,17,0.22)] lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <span className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-wide text-ink">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-success" />
                Live nursery availability
              </span>
              <span className="text-sm text-ink/72">
                Updated{" "}
                <strong className="font-semibold text-ink">{formatDisplayDate(lastUpdated)}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-xs font-medium text-ink/75 tabular-ledger">
              <span>
                <strong className="font-sans text-lg font-bold text-ink">
                  {availablePuppies.length}
                </strong>{" "}
                Available
              </span>
              <span>
                <strong className="font-sans text-lg font-bold text-ink">{reservedCount}</strong>{" "}
                Reserved
              </span>
              <span>
                <strong className="font-sans text-lg font-bold text-ink">
                  {upcomingLitters.length}
                </strong>{" "}
                Upcoming {upcomingLitters.length === 1 ? "Litter" : "Litters"}
              </span>
              <Link
                href="/puppies"
                className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-1.5 font-semibold text-burnt-orange-text transition-colors hover:bg-burnt-orange hover:text-ink"
              >
                Full catalogue
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {availablePuppies.length > 0 ? (
            <div className="mt-14">
              <div className="mb-10 grid gap-4 lg:grid-cols-12 lg:items-end">
                <h2 className="font-sans text-3xl font-bold tracking-[-0.03em] text-ink sm:text-5xl lg:col-span-6">
                  Currently{" "}
                  <span className="font-serif font-normal italic">available companions</span>
                </h2>
                <p className="text-base text-ink/75 lg:col-span-6 lg:text-right">
                  Individual portraits, computed ages, and transparent status labels synced live
                  from our nursery.
                </p>
              </div>
              <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
                {availablePuppies.map((puppy, idx) => (
                  <PuppyCard key={puppy.id} puppy={puppy} index={idx} />
                ))}
              </div>
            </div>
          ) : (
            /* Honest Empty State — Editorial Two-Column Ledger + Nursery Atmosphere */
            <div className="mt-14 grid gap-14 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-5">
                <p className="kicker text-ink/72">Honest Nursery Status</p>
                <h2 className="font-sans text-3xl leading-[1.08] font-bold tracking-[-0.03em] text-ink sm:text-5xl">
                  No puppies are{" "}
                  <span className="font-serif font-normal italic">available right now</span>.
                </h2>
                <p className="prose-editorial text-base leading-relaxed text-ink/85">
                  We raise only a small number of home-socialized litters each year so every puppy
                  receives undivided attention. We never display stock photography or unavailable
                  puppies to fill a page.
                </p>
                <div className="flex flex-wrap gap-4 pt-2">
                  <Button asChild>
                    <Link href="/upcoming-litters">Explore Upcoming Litters</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/apply">Early Family Application</Link>
                  </Button>
                </div>

                <div className="pt-3">
                  <EditorialImageReveal className="overflow-hidden rounded-[20px] bg-cream-subtle shadow-sm">
                    <EditorialPhoto
                      editorialSrc="/images/editorial/nursery-basket.jpg"
                      altText="Two young Chihuahua littermates sleeping peacefully in a woven seagrass basket lined with unbleached ivory linen"
                      aspectRatio="4:3"
                      width={800}
                      sizes="(max-width: 1024px) 100vw, 40vw"
                    />
                  </EditorialImageReveal>
                  <p className="mt-2.5 text-xs text-ink/72">
                    Editorial nursery study · Not an available puppy listing.
                  </p>
                </div>
              </div>

              <div className="space-y-10 lg:col-span-7 lg:border-l lg:border-ink/15 lg:pl-12">
                {upcomingLitters.length > 0 ? (
                  <div>
                    <div className="flex items-baseline justify-between">
                      <p className="kicker text-ink/72">Planned Seasonal Pairings</p>
                      <Link
                        href="/upcoming-litters"
                        className="editorial-link text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text"
                      >
                        View Calendar
                      </Link>
                    </div>
                    <div className="mt-4 divide-y divide-ink/18 border-y border-ink/18">
                      {upcomingLitters.slice(0, 3).map((litter) => (
                        <div
                          key={litter.id}
                          className="grid gap-3 py-5 sm:grid-cols-12 sm:items-center"
                        >
                          <div className="sm:col-span-6">
                            <p className="font-serif text-2xl font-normal text-ink">
                              {litter.name}
                            </p>
                            <p className="mt-0.5 text-sm text-ink/78">
                              {litter.sire?.name || "Sire TBD"} &times;{" "}
                              {litter.dam?.name || "Dam TBD"}
                            </p>
                          </div>
                          <div className="text-sm text-ink/78 sm:col-span-4">
                            {litter.expectedWhelpDate
                              ? `Expected ${formatDisplayDate(litter.expectedWhelpDate)}`
                              : "Seasonal timing TBD"}
                          </div>
                          <div className="sm:col-span-2 sm:text-right">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-burnt-orange-text">
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-burnt-orange"
                              />
                              {litter.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <WaitlistForm surface="transparent" />
              </div>
            </div>
          )}
        </div>
      </EditorialReveal>

      {/* =================================================================== */}
      {/* 3. FULL-BLEED PHOTOGRAPHIC MOMENT & BREEDING PHILOSOPHY             */}
      {/* =================================================================== */}
      <EditorialReveal className="bg-cream pb-24 sm:pb-32">
        {/* Full-bleed edge-to-edge editorial spread with scroll-linked parallax */}
        <div className="mx-auto max-w-[100rem]">
          <ScrollParallaxFrame offsetPx={18} className="relative bg-cream-subtle">
            <EditorialImageReveal className="relative overflow-hidden bg-cream-subtle">
              <EditorialPhoto
                editorialSrc="/images/editorial/philosophy-home.jpg"
                altText="Long-coat cream American Chihuahua resting peacefully on a hand-woven wool rug in a sunlit oak living room"
                aspectRatio="16:9"
                width={1600}
                className="max-h-[72vh] w-full"
                sizes="100vw"
              />
            </EditorialImageReveal>
          </ScrollParallaxFrame>
          <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-2 px-5 pt-3.5 text-xs text-ink/72 sm:px-8 lg:px-12">
            <span>
              Raised inside living rooms filled with daylight and unhurried daily routines.
            </span>
            <span className="kicker">Editorial Brand Atmosphere</span>
          </div>
        </div>

        {/* Asymmetric Manifesto + Hairline Numbered Ledger */}
        <div className="mx-auto mt-20 max-w-[90rem] px-5 sm:px-8 lg:mt-24 lg:px-12">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <p className="kicker text-ink/72">Our Breeding Philosophy</p>
              <LineMaskHeading className="mt-3 font-sans text-3xl leading-[1.08] font-bold tracking-[-0.03em] text-ink sm:text-5xl">
                Quiet stewardship <span className="font-serif font-normal italic">over volume</span>
                .
              </LineMaskHeading>
            </div>
            <div className="space-y-5 lg:col-span-6">
              <p className="prose-editorial text-base leading-[1.75] text-ink/85">
                Every pairing is considered across a fifteen-year horizon—prioritizing cardiac and
                orthopedic soundness, confident companion temperament, and faithful American
                Chihuahua breed type.
              </p>
              <Link
                href="/breeding-philosophy"
                className="editorial-link text-xs font-semibold uppercase tracking-[0.16em] text-burnt-orange-text"
              >
                Read the Full Philosophy
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <EditorialRule className="mt-14 h-px w-full bg-ink/25" />

          <StaggerGroup className="divide-y divide-ink/18">
            {PHILOSOPHY_PRINCIPLES.map((item) => (
              <StaggerItem
                key={item.title}
                className="grid gap-4 py-8 lg:grid-cols-12 lg:items-baseline lg:py-9"
              >
                <div className="flex items-center gap-3 lg:col-span-5">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full bg-burnt-orange"
                  />
                  <h3 className="font-serif text-2xl font-normal text-ink sm:text-[1.75rem]">
                    {item.title}
                  </h3>
                </div>
                <p className="prose-editorial text-base leading-relaxed text-ink/85 lg:col-span-7">
                  {item.body}
                </p>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </EditorialReveal>

      {/* =================================================================== */}
      {/* 4. MEET THE PARENTS (Warm Sand Staggered Editorial Gallery)         */}
      {/* =================================================================== */}
      <EditorialReveal className="border-y border-ink/15 bg-cream-subtle/75 py-24 sm:py-32">
        <div className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="kicker text-ink/72">Foundation Dogs</p>
              <h2 className="mt-3 font-sans text-3xl leading-[1.06] font-bold tracking-[-0.03em] text-ink sm:text-5xl">
                Meet the <span className="font-serif font-normal italic">parents</span>
              </h2>
            </div>
            <div className="lg:col-span-5 lg:text-right">
              <Link
                href="/parents"
                className="editorial-link text-xs font-semibold uppercase tracking-[0.16em] text-burnt-orange-text"
              >
                Explore All Parent Profiles &amp; Clearances
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:items-start">
            {/* Editorial Outdoor Atmosphere Diptych */}
            <div className="space-y-6 lg:col-span-5">
              <EditorialImageReveal className="overflow-hidden rounded-[20px] bg-cream-subtle shadow-sm">
                <EditorialPhoto
                  editorialSrc="/images/editorial/garden-companion.jpg"
                  altText="Chocolate-and-tan smooth-coat American Chihuahua standing attentively on a sunlit limestone garden path bordered by muted sage lavender"
                  aspectRatio="4:3"
                  width={1200}
                  sizes="(max-width: 1024px) 100vw, 42vw"
                />
              </EditorialImageReveal>
              <div className="grid grid-cols-12 items-center gap-5">
                <div className="col-span-5">
                  <EditorialImageReveal className="overflow-hidden rounded-[18px] bg-cream-subtle shadow-sm">
                    <EditorialPhoto
                      editorialSrc="/images/editorial/hero-longcoat.jpg"
                      altText="Long-coat cream-and-fawn American Chihuahua seated gracefully on travertine stone"
                      aspectRatio="3:4"
                      width={640}
                      sizes="(max-width: 1024px) 40vw, 18vw"
                    />
                  </EditorialImageReveal>
                </div>
                <p className="col-span-7 text-sm leading-relaxed text-ink/85">
                  Both smooth-coat and long-coat foundation dogs live as cherished members of our
                  household. Titles and veterinary clearances appear strictly when verified on file.
                </p>
              </div>
            </div>

            {/* Staggered Parent Profile Plates */}
            <div className="grid gap-8 sm:grid-cols-2 lg:col-span-7">
              {parents.length === 0 ? (
                <div className="col-span-full rounded-2xl border border-ink/12 bg-white p-6 text-base text-ink/85">
                  Parent profiles and verified clearance records will appear here once published by
                  the breeder.
                </div>
              ) : (
                parents.slice(0, 2).map((parent, idx) => (
                  <article
                    key={parent.id}
                    className={
                      idx === 1
                        ? "flex flex-col overflow-hidden rounded-[20px] border border-ink/12 bg-white shadow-[0_14px_34px_-24px_rgba(17,17,17,0.2)] lg:mt-14"
                        : "flex flex-col overflow-hidden rounded-[20px] border border-ink/12 bg-white shadow-[0_14px_34px_-24px_rgba(17,17,17,0.2)]"
                    }
                  >
                    <EditorialPhoto
                      publicId={parent.primaryPhoto?.publicId}
                      altText={
                        parent.primaryPhoto?.altText ||
                        `${parent.name}, ${parent.coatColor} Chihuahua ${parent.sex === "male" ? "sire" : "dam"}`
                      }
                      aspectRatio="4:5"
                      width={640}
                      focalX={parent.primaryPhoto?.focalX}
                      focalY={parent.primaryPhoto?.focalY}
                      isSample={parent.isSample}
                      placeholderLabel={
                        parent.isSample
                          ? "Sample parent profile — upload portrait in Admin"
                          : "Photo coming soon"
                      }
                    />
                    <div className="flex flex-1 flex-col p-6">
                      <p className="kicker text-ink/72">
                        {parent.sex === "male" ? "Sire" : "Dam"} ·{" "}
                        {parent.coatType === "long" ? "Long Coat" : "Smooth Coat"}
                      </p>
                      <h3 className="mt-1.5 font-serif text-3xl font-normal text-ink">
                        {parent.name}
                      </h3>
                      <p className="mt-1 text-sm text-ink/78">
                        {parent.coatColor}
                        {parent.weightLbs ? ` · ${parent.weightLbs} lbs` : ""}
                      </p>
                      <div className="mt-auto pt-5">
                        <Link
                          href={`/parents/${parent.slug}`}
                          className="editorial-link text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text"
                        >
                          Profile &amp; Clearances
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      </EditorialReveal>

      {/* =================================================================== */}
      {/* 5. HEALTH & VETERINARY STANDARDS (Ink Black High-Contrast Band)     */}
      {/* =================================================================== */}
      <EditorialReveal className="bg-ink py-24 text-cream sm:py-32">
        <div className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-14 lg:grid-cols-12 lg:items-start">
            <div className="space-y-6 lg:sticky lg:top-28 lg:col-span-5">
              <p className="kicker text-cream/75">Health &amp; Veterinary Standards</p>
              <h2 className="font-sans text-3xl leading-[1.08] font-bold tracking-[-0.03em] text-cream sm:text-5xl">
                Specific testing over{" "}
                <span className="font-serif font-normal italic">vague promises</span>.
              </h2>
              <p className="prose-editorial text-base leading-[1.75] text-cream/85">
                Trust is earned through verifiable records, not marketing slogans. We publish each
                parent&apos;s actual examination dates and registry certificates strictly as
                documented by our veterinarian.
              </p>
              <div className="flex flex-wrap gap-4 pt-3">
                <Button asChild variant="primary">
                  <Link href="/health-standards">Full Health Standards</Link>
                </Button>
                <Link
                  href="/legal/health-guarantee"
                  className="inline-flex min-h-11 items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-cream underline decoration-cream/50 underline-offset-8 hover:text-burnt-orange"
                >
                  Plain-Language Guarantee
                </Link>
              </div>

              <div className="pt-4">
                <EditorialImageReveal className="overflow-hidden rounded-[6px] border border-cream/15 bg-ink">
                  <EditorialPhoto
                    editorialSrc="/images/editorial/vet-stewardship.jpg"
                    altText="Gentle veterinary heart auscultation check on a calm fawn smooth-coat Chihuahua seated on a cream cotton towel"
                    aspectRatio="4:3"
                    width={800}
                    sizes="(max-width: 1024px) 100vw, 38vw"
                  />
                </EditorialImageReveal>
                <p className="mt-2.5 text-xs text-cream/70">
                  Routine veterinary cardiac and orthopedic evaluation prior to any pairing.
                </p>
              </div>
            </div>

            <StaggerGroup className="divide-y divide-cream/20 border-y border-cream/20 lg:col-span-7">
              {HEALTH_PROTOCOLS.map((item) => (
                <StaggerItem key={item.title} className="py-8">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-burnt-orange"
                    />
                    <h3 className="font-serif text-2xl font-normal text-cream sm:text-[1.85rem]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-2.5 pl-5 text-base leading-relaxed text-cream/85">
                    {item.detail}
                  </p>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </div>
      </EditorialReveal>

      {/* =================================================================== */}
      {/* 6. PUPPY DEVELOPMENT & SOCIALIZATION (Flagship Sticky Scroll Story) */}
      {/* =================================================================== */}
      <DevelopmentScrollStory chapters={DEVELOPMENT_CHAPTERS} />

      {/* =================================================================== */}
      {/* 7. PLACEMENT PROCESS & TRANSPARENT TERMS                            */}
      {/* =================================================================== */}
      <EditorialReveal className="border-y border-ink/15 bg-cream-subtle/55 py-24 sm:py-32">
        <div className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <p className="kicker text-ink/72">Simple &amp; Unhurried</p>
              <h2 className="mt-3 font-sans text-3xl leading-[1.06] font-bold tracking-[-0.03em] text-ink sm:text-5xl">
                Our placement <span className="font-serif font-normal italic">process</span>
              </h2>
              <p className="prose-editorial mt-4 text-base leading-relaxed text-ink/82">
                Every companion transitions home with unhurried preparation, documented veterinary
                care, and personal guidance—never automated checkouts or unaccompanied cargo.
              </p>
            </div>
            <div className="lg:col-span-6">
              <EditorialImageReveal className="overflow-hidden rounded-[20px] border border-ink/10 bg-cream-subtle shadow-sm">
                <EditorialPhoto
                  editorialSrc="/images/editorial/go-home-day.jpg"
                  altText="Poised cream smooth-coat Chihuahua peeking calmly from a structured cream cabin travel carrier beside a ribbon-tied placement dossier"
                  aspectRatio="16:10"
                  width={1200}
                  sizes="(max-width: 1024px) 100vw, 48vw"
                />
              </EditorialImageReveal>
            </div>
          </div>

          <StaggerGroup className="mt-14 grid gap-10 border-t border-ink/22 pt-10 md:grid-cols-2 lg:grid-cols-4">
            {PLACEMENT_STEPS.map((step) => (
              <StaggerItem key={step.title} className="space-y-3">
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-8 rounded-full bg-burnt-orange/75"
                />
                <h3 className="font-serif text-2xl font-normal text-ink">{step.title}</h3>
                <p className="text-sm leading-relaxed text-ink/85">{step.body}</p>
              </StaggerItem>
            ))}
          </StaggerGroup>

          {/* Transparent Pricing & Included Architectural Dossier */}
          <div className="mt-16 grid overflow-hidden rounded-[22px] border border-ink/12 bg-white shadow-[0_18px_44px_-28px_rgba(17,17,17,0.22)] lg:grid-cols-12">
            <div className="p-8 sm:p-10 lg:col-span-6">
              <p className="kicker text-ink/72">In Plain View</p>
              <h3 className="mt-2 font-serif text-3xl font-normal text-ink">
                Placement Fees &amp; Deposit Terms
              </h3>
              <p className="mt-4 text-base leading-relaxed text-ink/90">
                {settings.placementFeeRangeNote}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-ink/78">
                {settings.depositTermsSummary}
              </p>
              <div className="mt-7 flex flex-wrap gap-6 text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text">
                <Link href="/placement-process" className="editorial-link">
                  Full Placement &amp; Travel Options
                </Link>
                <Link href="/legal/deposit-policy" className="editorial-link">
                  Deposit &amp; Refund Policy
                </Link>
              </div>
            </div>

            <div className="border-t border-ink/14 bg-cream/50 p-8 sm:p-10 lg:col-span-6 lg:border-t-0 lg:border-l">
              <p className="kicker text-ink/72">Every Companion Includes</p>
              <ul className="mt-5 divide-y divide-ink/12 text-sm text-ink/90">
                {settings.includedWithPuppy.map((item) => (
                  <li key={item} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-burnt-orange"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </EditorialReveal>

      {/* =================================================================== */}
      {/* 8. GENUINE FAMILY EXPERIENCES (Asymmetric Companion Spread)         */}
      {/* =================================================================== */}
      <EditorialReveal className="bg-cream py-24 sm:py-32">
        <div className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <ScrollParallaxFrame offsetPx={14} className="rounded-[20px] bg-cream-subtle">
                <EditorialImageReveal className="overflow-hidden rounded-[20px] bg-cream-subtle shadow-sm">
                  <EditorialPhoto
                    editorialSrc="/images/editorial/family-bond.jpg"
                    altText="Chocolate-and-tan smooth-coat Chihuahua curled contentedly in a person's lap on an oatmeal Belgian linen sofa in warm afternoon window light"
                    aspectRatio="16:10"
                    width={1200}
                    sizes="(max-width: 1024px) 100vw, 48vw"
                  />
                </EditorialImageReveal>
              </ScrollParallaxFrame>
              <p className="mt-3 text-xs text-ink/72">
                Quiet companionship at home · Editorial lifestyle study.
              </p>
            </div>

            <div className="lg:col-span-6 lg:pl-8">
              <p className="kicker text-ink/72">Verified Families Only</p>
              <h2 className="mt-3 font-sans text-3xl leading-[1.06] font-bold tracking-[-0.03em] text-ink sm:text-5xl">
                Genuine family <span className="font-serif font-normal italic">experiences</span>
              </h2>

              {testimonials.length === 0 ? (
                <div className="mt-8 border-y border-ink/18 py-8">
                  <span
                    aria-hidden="true"
                    className="block font-serif text-5xl leading-none text-burnt-orange-text/70"
                  >
                    &ldquo;
                  </span>
                  <p className="mt-2 font-serif text-2xl leading-relaxed italic font-light text-ink/90">
                    We publish reflections exclusively from real Chichilicious families who have
                    granted written consent—never fabricated reviews.
                  </p>
                  <p className="mt-4 text-sm text-ink/72">
                    Verified family notes appear here as they are approved in our studio.
                  </p>
                </div>
              ) : (
                <div className="mt-8 divide-y divide-ink/18 border-t border-ink/18">
                  {testimonials.slice(0, 3).map((t) => (
                    <blockquote key={t.id} className="py-7">
                      <p className="font-serif text-2xl leading-relaxed italic font-light text-ink">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                      <footer className="mt-4 flex flex-wrap items-baseline justify-between gap-2 text-xs uppercase tracking-[0.14em] text-ink/72">
                        <span className="font-semibold text-ink">{t.familyName}</span>
                        <span>
                          {t.location}
                          {t.puppyName ? ` · Family of ${t.puppyName}` : ""}
                        </span>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              )}

              <div className="mt-7">
                <Link
                  href="/family-experiences"
                  className="editorial-link text-xs font-semibold uppercase tracking-[0.16em] text-burnt-orange-text"
                >
                  Read Family Stories
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </EditorialReveal>

      {/* =================================================================== */}
      {/* 9. PRIVATE INQUIRY STUDIO (Split Correspondence Composition)        */}
      {/* =================================================================== */}
      <EditorialReveal
        id="contact"
        className="border-t border-ink/18 bg-cream-subtle/40 py-24 sm:py-32"
      >
        <div className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <p className="kicker text-ink/72">Private Correspondence</p>
              <h2 className="font-sans text-3xl leading-[1.06] font-bold tracking-[-0.03em] text-ink sm:text-5xl">
                We welcome your <span className="font-serif font-normal italic">questions</span>.
              </h2>
              <p className="prose-editorial text-base leading-relaxed text-ink/85">
                Whether you are ready to introduce your home or thoughtfully researching the breed
                for the coming year, we read and answer every message personally.
              </p>

              <EditorialImageReveal className="overflow-hidden rounded-[20px] border border-ink/10 bg-cream-subtle shadow-sm">
                <EditorialPhoto
                  editorialSrc="/images/editorial/correspondence-desk.jpg"
                  altText="Cream long-coat Chihuahua resting serenely on a woven linen cushion beside a pale oak writing desk with stationery and tea"
                  aspectRatio="4:3"
                  focalY={0.58}
                  width={800}
                  sizes="(max-width: 1024px) 100vw, 38vw"
                />
              </EditorialImageReveal>

              <dl className="divide-y divide-ink/18 border-y border-ink/18 text-sm">
                <div className="flex justify-between gap-4 py-4">
                  <dt className="kicker text-ink/72">Location</dt>
                  <dd className="text-right font-medium text-ink">{settings.locationDisplay}</dd>
                </div>
                <div className="flex justify-between gap-4 py-4">
                  <dt className="kicker text-ink/72">Response Time</dt>
                  <dd className="text-right font-medium text-ink">{settings.responseTime}</dd>
                </div>
                <div className="flex justify-between gap-4 py-4">
                  <dt className="kicker text-ink/72">Direct Email</dt>
                  <dd className="text-right font-medium text-ink">{settings.email}</dd>
                </div>
                <div className="flex justify-between gap-4 py-4">
                  <dt className="kicker text-ink/72">Telephone</dt>
                  <dd className="text-right font-medium text-ink">{settings.phone}</dd>
                </div>
                {settings.stateLicenseNumber ? (
                  <div className="flex justify-between gap-4 py-4">
                    <dt className="kicker text-ink/72">Breeder License</dt>
                    <dd className="text-right font-medium text-ink">
                      {settings.stateLicenseNumber}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>

            <div className="rounded-[22px] border border-ink/12 bg-white p-7 shadow-[0_18px_44px_-28px_rgba(17,17,17,0.22)] sm:p-10 lg:col-span-7">
              <InquiryForm compact />
            </div>
          </div>
        </div>
      </EditorialReveal>
    </>
  );
}
