import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Award,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  FileText,
  Heart,
  HeartHandshake,
  Home,
  Mail,
  MapPin,
  Phone,
  Plane,
  Scale,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { getPublicPuppies, getPuppyBySlug } from "@/features/puppies/service";
import { getSiteSettings } from "@/features/site/service";
import {
  EditorialImageReveal,
  EditorialReveal,
  LineMaskHeading,
} from "@/components/motion/EditorialMotion";
import { PuppyCard } from "@/components/public/PuppyCard";
import {
  CompanionFaqList,
  DossierChapterNav,
  SharePuppyButton,
} from "@/components/public/PuppyDetailInteractions";
import { PuppyGallery } from "@/components/public/PuppyGallery";
import { SavePuppyButton } from "@/components/public/SavePuppyButton";
import { Button } from "@/components/ui/Button";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { computeAgeFromDob, formatCurrencyCents, formatDisplayDate } from "@/lib/utils";
import { buildCloudinaryImageUrl } from "@/lib/cloudinary/url";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const puppy = await getPuppyBySlug(slug);
  if (!puppy) return { title: "Puppy Not Found", robots: { index: false, follow: false } };
  const coat = puppy.coatType === "long" ? "Long Coat" : "Smooth Coat";
  return buildPageMetadata({
    title: `${puppy.name} — ${coat} ${puppy.coatColor} Chihuahua`,
    description: `${puppy.name} is a ${puppy.sex} ${coat.toLowerCase()} ${puppy.coatColor} American Chihuahua puppy (${puppy.status}). View full dossier, veterinary summary, lineage, included essentials, and placement details.`,
    path: `/puppies/${puppy.slug}`,
  });
}

const VET_PROTOCOL_STEPS = [
  {
    title: "Licensed Veterinary Wellness Exam",
    detail:
      "Nose-to-tail physical evaluation including heart auscultation, patella check, dentition, and overall thriftiness before departure.",
  },
  {
    title: "Age-Appropriate Vaccines & Deworming",
    detail:
      "Every immunization and preventative deworming milestone is individually dated and transferred to your veterinarian.",
  },
  {
    title: "Written Health Guarantee & Identification",
    detail:
      "Accompanied by our written genetic and wellness assurance plus permanent microchip documentation.",
  },
  {
    title: "Complete Care & Transition Dossier",
    detail:
      "Detailed feeding cadence, comfort scent blanket, nursery transition notes, and direct breeder guidance.",
  },
];

const PLACEMENT_JOURNEY_STEPS = [
  {
    title: "Introduce Your Family",
    body: "Share a brief inquiry or family application so we can learn about your home rhythm and companion preferences.",
  },
  {
    title: "Personal Conversation & Video Call",
    body: "We speak personally and gladly arrange live video introductions so you can observe temperament and movement.",
  },
  {
    title: "Thoughtful Match & Reservation",
    body: "Once approved, a reservation holds your companion exclusively with weekly portrait updates until go-home day.",
  },
  {
    title: "Go-Home Day & Lifetime Support",
    body: "Welcome your puppy home in person or via hand-carried flight nanny, backed by lifelong breeder mentorship.",
  },
];

export default async function PuppyProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [puppy, settings, { puppies: allPuppies }] = await Promise.all([
    getPuppyBySlug(slug),
    getSiteSettings(),
    getPublicPuppies({ statuses: ["available", "reserved", "upcoming"] }),
  ]);
  if (!puppy) notFound();

  const relatedPuppies = allPuppies.filter((p) => p.id !== puppy.id).slice(0, 3);

  const age =
    puppy.ageWeeks != null && puppy.ageWeeks > 0
      ? `${puppy.ageWeeks} ${puppy.ageWeeks === 1 ? "week" : "weeks"} old`
      : computeAgeFromDob(puppy.dob);
  const coatLabel = puppy.coatType === "long" ? "Long Coat" : "Smooth Coat";
  const sexLabel = puppy.sex === "male" ? "Male" : "Female";

  const expectedWeightText =
    puppy.expectedAdultWeightMinLbs && puppy.expectedAdultWeightMaxLbs
      ? `${puppy.expectedAdultWeightMinLbs}–${puppy.expectedAdultWeightMaxLbs} lbs`
      : puppy.expectedAdultWeightMinLbs
        ? `Approx. ${puppy.expectedAdultWeightMinLbs} lbs`
        : "4–6 lbs (breed typical)";

  const minProjection = puppy.expectedAdultWeightMinLbs ?? 3.5;
  const maxProjection = puppy.expectedAdultWeightMaxLbs ?? 5.5;
  // Map 1.5..7.5 lbs range onto 0..100% visual breed scale
  const scaleMinPct = Math.max(4, Math.min(92, ((minProjection - 1.5) / 6) * 100));
  const scaleMaxPct = Math.max(scaleMinPct + 8, Math.min(96, ((maxProjection - 1.5) / 6) * 100));

  const effectiveDepositCents = puppy.depositCents ?? settings.defaultDepositCents;
  const hasRealPhone = Boolean(settings.phone && !settings.phone.includes("["));
  const hasRealEmail = Boolean(settings.email && !settings.email.includes("["));
  const hasRealLocation = Boolean(
    settings.locationDisplay && !settings.locationDisplay.includes("[")
  );

  const companionFaqs = [
    {
      question: `How do I reserve ${puppy.name}?`,
      answer: `Begin by submitting an inquiry or family application for ${puppy.name}. We personally reply ${settings.responseTime.toLowerCase()} to answer your questions, schedule a live video call, and review our written agreement before any reservation deposit is accepted.`,
    },
    {
      question: `When can ${puppy.name} come home?`,
      answer: puppy.goHomeReadyDate
        ? `${puppy.name}'s estimated go-home readiness date is ${formatDisplayDate(puppy.goHomeReadyDate)}, following our licensed veterinary wellness examination and age-appropriate immunizations.`
        : `Our American Chihuahua puppies transition to their new homes once they are at least 10–12 weeks old, eating confidently, and cleared by our licensed veterinarian.`,
    },
    {
      question: "What travel and pickup arrangements are available?",
      answer:
        settings.deliveryOptions.length > 0
          ? settings.deliveryOptions.map((opt) => `${opt.title}: ${opt.description}`).join(" ")
          : "Families are welcome to arrange in-person pickup or dedicated in-cabin flight nanny travel so your puppy is never shipped in cargo.",
    },
    {
      question: "What is your reservation deposit policy?",
      answer: settings.depositTermsSummary,
    },
  ];

  const siteUrl = getSiteUrl();
  const primaryPhotoPublicId = puppy.photos[0]?.publicId;
  const primaryPhotoUrl = primaryPhotoPublicId
    ? buildCloudinaryImageUrl({ publicId: primaryPhotoPublicId, width: 1200 })
    : `${siteUrl}/puppies/${puppy.slug}/opengraph-image`;

  const breadcrumbNode = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Available Puppies", path: "/puppies" },
    { name: puppy.name, path: `/puppies/${puppy.slug}` },
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbNode.itemListElement,
      },
      {
        "@type": "Thing",
        name: `${puppy.name} — ${coatLabel} ${puppy.coatColor} American Chihuahua Puppy`,
        url: `${siteUrl}/puppies/${puppy.slug}`,
        image: primaryPhotoUrl,
        description:
          puppy.personalityNotes ||
          `${sexLabel} ${coatLabel} ${puppy.coatColor} American Chihuahua puppy raised at ${settings.businessName}.`,
      },
      {
        "@type": "FAQPage",
        mainEntity: companionFaqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="pb-24 lg:pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-[90rem] px-5 pt-6 sm:px-8 sm:pt-10 lg:px-12">
        {/* Luxury Breadcrumb & Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/12 pb-5">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ink/65">
            <Link href="/" className="transition-colors hover:text-ink">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-ink/40" aria-hidden="true" />
            <Link href="/puppies" className="transition-colors hover:text-ink">
              Puppies
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-ink/40" aria-hidden="true" />
            <span className="font-medium text-ink">{puppy.name}</span>
          </nav>

          <div className="flex items-center gap-2">
            <SharePuppyButton puppyName={puppy.name} />
            <SavePuppyButton slug={puppy.slug} puppyName={puppy.name} />
          </div>
        </div>

        {/* Asymmetric Luxury Lookbook Split */}
        <div className="mt-8 grid gap-10 lg:mt-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left Stage: Portrait Gallery + Trust Pillars */}
          <div className="space-y-6 lg:col-span-7">
            <PuppyGallery puppyName={puppy.name} photos={puppy.photos} isSample={puppy.isSample} />

            {/* 3-Column Stewardship Trust Strip */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-ink/10 bg-cream-elevated p-4">
                <div className="flex items-center gap-2 text-burnt-orange-text">
                  <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">
                    Home Raised
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/75">
                  Daily handling &amp; calm household socialization from day one.
                </p>
              </div>
              <div className="rounded-2xl border border-ink/10 bg-cream-elevated p-4">
                <div className="flex items-center gap-2 text-burnt-orange-text">
                  <Stethoscope className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">
                    Vet Cleared
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/75">
                  Licensed physical exam, vaccines &amp; written health guarantee.
                </p>
              </div>
              <div className="rounded-2xl border border-ink/10 bg-cream-elevated p-4">
                <div className="flex items-center gap-2 text-burnt-orange-text">
                  <HeartHandshake className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">
                    Lifetime Bond
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/75">
                  Ongoing breeder guidance &amp; personal transition support.
                </p>
              </div>
            </div>
          </div>

          {/* Right Stage: Sticky Elevated Luxury Dossier Card */}
          <aside className="lg:sticky lg:top-28 lg:col-span-5">
            <div className="rounded-[24px] border border-ink/12 bg-white/90 p-6 shadow-[0_30px_70px_-35px_rgba(17,17,17,0.22)] backdrop-blur-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <StatusBadge status={puppy.status} />
                {puppy.litterName ? (
                  <span className="rounded-full border border-ink/12 bg-cream px-3 py-1 text-[11px] font-medium text-ink/75">
                    Litter · {puppy.litterName}
                  </span>
                ) : hasRealLocation ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink/65">
                    <MapPin className="h-3 w-3 text-burnt-orange" aria-hidden="true" />
                    {settings.locationDisplay}
                  </span>
                ) : null}
              </div>

              <LineMaskHeading as="h1" className="type-display mt-4 font-normal text-ink">
                {puppy.name}
              </LineMaskHeading>
              <p className="mt-1.5 text-sm font-medium text-ink/68">
                {sexLabel} · {coatLabel} · {puppy.coatColor} American Chihuahua
              </p>

              {/* 4-Chip At-a-Glance Snapshot */}
              <div className="mt-6 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-ink/10 bg-cream/70 px-3.5 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                    Age
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-ink tabular-ledger">{age}</p>
                </div>
                <div className="rounded-xl border border-ink/10 bg-cream/70 px-3.5 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                    Coat
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">{coatLabel}</p>
                </div>
                <div className="rounded-xl border border-ink/10 bg-cream/70 px-3.5 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                    Color
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-ink">
                    {puppy.coatColor}
                  </p>
                </div>
                <div className="rounded-xl border border-ink/10 bg-cream/70 px-3.5 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                    Est. Adult Size
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-ink tabular-ledger">
                    {expectedWeightText}
                  </p>
                </div>
              </div>

              {/* Breeder Temperament Note */}
              <div className="mt-6 rounded-2xl border-l-2 border-burnt-orange bg-cream/55 px-4 py-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-burnt-orange-text">
                  Breeder&apos;s Note on {puppy.name}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink/85">
                  {puppy.personalityNotes ||
                    `${puppy.name} is being raised inside our quiet home nursery with gentle daily handling, early sound exposure, and individualized veterinary stewardship.`}
                </p>
              </div>

              {/* Placement Investment & Readiness Panel */}
              <div className="mt-6 rounded-2xl border border-ink/12 bg-cream-elevated p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/58">
                      Placement Investment
                    </p>
                    {puppy.feeEnabled && puppy.placementFeeCents !== null ? (
                      <p className="mt-0.5 font-serif text-3xl font-medium text-ink tabular-ledger">
                        {formatCurrencyCents(puppy.placementFeeCents)}
                      </p>
                    ) : (
                      <p className="mt-0.5 font-serif text-2xl font-normal text-ink">
                        Shared Upon Inquiry
                      </p>
                    )}
                  </div>
                  {effectiveDepositCents ? (
                    <div className="text-right">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/58">
                        Reservation Deposit
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-ink tabular-ledger">
                        {formatCurrencyCents(effectiveDepositCents)}
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3 text-xs text-ink/72">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-burnt-orange" aria-hidden="true" />
                    {puppy.goHomeReadyDate
                      ? `Go-home ready ${formatDisplayDate(puppy.goHomeReadyDate)}`
                      : "Transitions home at 10–12 weeks"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-ink/55" aria-hidden="true" />
                    Reply {settings.responseTime.toLowerCase()}
                  </span>
                </div>
              </div>

              {/* Primary & Secondary CTAs */}
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <Button asChild size="lg" className="flex-1">
                  <Link href={`/apply?puppy=${puppy.id}&name=${encodeURIComponent(puppy.name)}`}>
                    Inquire About {puppy.name}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="sm:w-auto">
                  <Link
                    href={`/apply?tab=application&puppy=${puppy.id}&name=${encodeURIComponent(puppy.name)}`}
                  >
                    Apply Now
                  </Link>
                </Button>
              </div>

              <p className="mt-3.5 text-center text-[11px] leading-relaxed text-ink/65">
                {settings.depositTermsSummary}
              </p>
            </div>
          </aside>
        </div>

        {/* Sticky Apple-Style Dossier Chapter Jump Navigation */}
        <div className="mt-14">
          <DossierChapterNav />
        </div>

        {/* CHAPTER 01 — Complete Companion Specifications & Growth Projection */}
        <section id="specifications" className="scroll-mt-36 pt-16 sm:pt-20">
          <EditorialReveal>
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <p className="kicker text-burnt-orange-text">Companion Dossier</p>
                <h2 className="type-headline mt-2 font-normal text-ink">
                  Complete <span className="italic font-light">Specifications</span>
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/78">
                  Every recorded physical trait, current weight check, and go-home detail for{" "}
                  {puppy.name}, synced directly from our nursery records.
                </p>

                <dl className="mt-8 grid grid-cols-1 divide-y divide-ink/12 border-y border-ink/16 text-sm sm:grid-cols-2 sm:gap-x-10">
                  {[
                    { label: "Call Name", value: puppy.name },
                    { label: "Availability", value: puppy.status, capitalize: true },
                    { label: "Sex", value: sexLabel },
                    { label: "Current Age", value: age },
                    { label: "Coat Variety", value: coatLabel },
                    { label: "Coat Color", value: puppy.coatColor },
                    {
                      label: "Distinctive Markings",
                      value: puppy.markings || "Clean classic markings",
                    },
                    {
                      label: "Current Weight",
                      value: puppy.currentWeightOz
                        ? `${puppy.currentWeightOz} oz (${(puppy.currentWeightOz / 16).toFixed(2)} lbs)`
                        : "Logged at weekly nursery weigh-in",
                    },
                    {
                      label: "Estimated Adult Weight",
                      value: expectedWeightText,
                    },
                    {
                      label: "Litter Pairing",
                      value: puppy.litterName || "Private Home Nursery",
                    },
                    {
                      label: "Go-Home Readiness",
                      value: puppy.goHomeReadyDate
                        ? formatDisplayDate(puppy.goHomeReadyDate)
                        : "10–12 weeks (veterinary cleared)",
                    },
                    {
                      label: "Microchip Identification",
                      value: puppy.microchipNumber
                        ? "Registered & documented on file"
                        : "Placed & registered prior to go-home",
                    },
                  ].map((row) => (
                    <div key={row.label} className="flex items-baseline justify-between gap-4 py-4">
                      <dt className="text-xs font-medium uppercase tracking-[0.12em] text-ink/58">
                        {row.label}
                      </dt>
                      <dd
                        className={`text-right font-medium text-ink ${row.capitalize ? "capitalize" : ""}`}
                      >
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Right Column: Adult Size Visual Scale + Weight Progression Ledger */}
              <div className="space-y-5 lg:col-span-5">
                <div className="rounded-[22px] border border-ink/12 bg-cream-elevated p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Scale className="h-4 w-4 text-burnt-orange" aria-hidden="true" />
                      <h3 className="font-serif text-2xl font-normal text-ink">
                        Adult Size Projection
                      </h3>
                    </div>
                    <span className="rounded-full bg-burnt-orange/12 px-3 py-1 text-xs font-semibold text-burnt-orange-text tabular-ledger">
                      {expectedWeightText}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-ink/72">
                    Estimated adult weight range based on parental weights and early growth curve.
                    Adult weight is always an educated estimate and cannot be guaranteed.
                  </p>

                  {/* Visual Breed Scale Bar */}
                  <div className="mt-6">
                    <div className="relative h-3 rounded-full bg-ink/10">
                      <div
                        style={{
                          left: `${scaleMinPct}%`,
                          width: `${scaleMaxPct - scaleMinPct}%`,
                        }}
                        className="absolute top-0 bottom-0 rounded-full bg-burnt-orange shadow-[0_2px_10px_rgba(217,84,30,0.45)]"
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] font-medium text-ink/58 tabular-ledger">
                      <span>2 lbs · Petite</span>
                      <span>4 lbs · Classic</span>
                      <span>6 lbs · Breed Standard</span>
                    </div>
                  </div>
                </div>

                {/* Individual Weight Log if Recorded */}
                {puppy.weightLog.length > 0 ? (
                  <div className="rounded-[22px] border border-ink/12 bg-white/80 p-6 sm:p-7">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-xl font-normal text-ink">
                        Nursery Weight Ledger
                      </h3>
                      <span className="text-xs text-ink/58 tabular-ledger">
                        {puppy.weightLog.length} check-ins
                      </span>
                    </div>
                    <ul className="mt-4 divide-y divide-ink/10 text-sm">
                      {puppy.weightLog.slice(0, 6).map((entry, idx) => (
                        <li
                          key={`${entry.date}-${idx}`}
                          className="flex items-center justify-between gap-4 py-2.5"
                        >
                          <div>
                            <p className="font-medium text-ink">{formatDisplayDate(entry.date)}</p>
                            {entry.note ? (
                              <p className="text-xs text-ink/65">{entry.note}</p>
                            ) : null}
                          </div>
                          <span className="font-semibold text-ink tabular-ledger">
                            {entry.weightOz} oz{" "}
                            <span className="font-normal text-ink/60">
                              ({(entry.weightOz / 16).toFixed(2)} lbs)
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="rounded-[22px] border border-ink/10 bg-white/75 p-6">
                    <div className="flex items-center gap-2 text-burnt-orange-text">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <p className="text-xs font-semibold uppercase tracking-[0.14em]">
                        Weekly Growth Transparency
                      </p>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-ink/78">
                      Reserved families receive weekly weight milestones, candid portrait updates,
                      and live video check-ins as {puppy.name} prepares for go-home day.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </EditorialReveal>
        </section>

        {/* CHAPTER 02 — Lineage & Pedigree */}
        <section id="lineage" className="scroll-mt-36 mt-20 border-t border-ink/15 pt-16 sm:pt-20">
          <EditorialReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="kicker text-burnt-orange-text">Lineage &amp; Foundation</p>
                <h2 className="type-headline mt-2 font-normal text-ink">
                  Parents &amp; <span className="italic font-light">Pedigree</span>
                </h2>
              </div>
              <Link
                href="/parents"
                className="editorial-link text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text"
              >
                Explore All Foundation Dogs
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {puppy.sire || puppy.dam ? (
              <div className="mt-10 grid gap-6 md:grid-cols-2">
                {[
                  { role: "Sire · Father", parent: puppy.sire },
                  { role: "Dam · Mother", parent: puppy.dam },
                ].map(({ role, parent }) =>
                  parent ? (
                    <Link
                      key={parent.id}
                      href={`/parents/${parent.slug}`}
                      className="group grid overflow-hidden rounded-[22px] border border-ink/12 bg-cream-elevated transition-all duration-300 hover:-translate-y-0.5 hover:border-burnt-orange/50 hover:shadow-[0_24px_54px_-28px_rgba(17,17,17,0.22)] sm:grid-cols-5"
                    >
                      <div className="sm:col-span-2">
                        <EditorialPhoto
                          publicId={parent.primaryPhotoPublicId}
                          editorialSrc={
                            parent.primaryPhotoPublicId
                              ? undefined
                              : "/images/editorial/parent-meadow.jpg"
                          }
                          altText={`${parent.name} — ${parent.coatColor} American Chihuahua`}
                          aspectRatio="4:5"
                          width={480}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="flex flex-col justify-between p-6 sm:col-span-3">
                        <div>
                          <p className="kicker text-burnt-orange-text">{role}</p>
                          <h3 className="mt-2 font-serif text-3xl font-normal text-ink transition-colors group-hover:text-burnt-orange-text">
                            {parent.name}
                          </h3>
                          {parent.registeredName ? (
                            <p className="mt-1 text-xs text-ink/62">{parent.registeredName}</p>
                          ) : null}

                          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-ink/12 pt-4 text-xs">
                            <div>
                              <dt className="text-ink/55">Coat &amp; Color</dt>
                              <dd className="mt-0.5 font-medium text-ink">
                                {parent.coatType === "long" ? "Long Coat" : "Smooth Coat"} ·{" "}
                                {parent.coatColor}
                              </dd>
                            </div>
                            {parent.weightLbs ? (
                              <div>
                                <dt className="text-ink/55">Adult Weight</dt>
                                <dd className="mt-0.5 font-medium text-ink tabular-ledger">
                                  {parent.weightLbs} lbs
                                </dd>
                              </div>
                            ) : null}
                          </dl>

                          {parent.titles ? (
                            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1 text-[11px] font-medium text-ink/80">
                              <Award className="h-3 w-3 text-burnt-orange" aria-hidden="true" />
                              {parent.titles}
                            </p>
                          ) : null}
                        </div>

                        <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text">
                          View Parent Profile
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </Link>
                  ) : null
                )}
              </div>
            ) : (
              <div className="mt-10 grid overflow-hidden rounded-[22px] border border-ink/12 bg-cream-elevated lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <EditorialPhoto
                    editorialSrc="/images/editorial/parent-meadow.jpg"
                    altText="Poised American Chihuahua standing on a sunlit limestone garden terrace"
                    aspectRatio="4:3"
                    width={900}
                    className="h-full w-full"
                  />
                </div>
                <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7">
                  <p className="kicker text-ink/65">Breeding Program Integrity</p>
                  <h3 className="mt-2 font-serif text-3xl font-normal text-ink">
                    Raised from our sound, beloved home companions.
                  </h3>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/78">
                    Pedigree profiles and parental health clearances for {puppy.name} are shared in
                    full during your personal breeder consultation. You can also explore our active
                    sires and dams directly.
                  </p>
                  <div className="mt-6">
                    <Button asChild variant="outline">
                      <Link href="/parents">
                        Meet Our Sires &amp; Dams
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </EditorialReveal>
        </section>

        {/* CHAPTER 03 — Veterinary Stewardship & Health Assurance */}
        <section
          id="veterinary"
          className="scroll-mt-36 mt-20 border-t border-ink/15 pt-16 sm:pt-20"
        >
          <EditorialReveal>
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
              <div className="space-y-6 lg:col-span-5">
                <div>
                  <p className="kicker text-burnt-orange-text">Veterinary Stewardship</p>
                  <h2 className="type-headline mt-2 font-normal text-ink">
                    Health &amp; <span className="italic font-light">Assurance</span>
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink/78">
                    Every puppy leaves our home with transparent, date-stamped veterinary
                    documentation and our written health guarantee.
                  </p>
                </div>

                <EditorialImageReveal className="overflow-hidden rounded-[20px] border border-ink/10 bg-cream-subtle">
                  <EditorialPhoto
                    editorialSrc="/images/editorial/vet-stewardship.jpg"
                    altText="Gentle veterinary wellness examination for an American Chihuahua puppy"
                    aspectRatio="4:3"
                    width={900}
                    sizes="(max-width: 1024px) 100vw, 40vw"
                  />
                </EditorialImageReveal>

                <Link
                  href="/health-standards"
                  className="editorial-link inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text"
                >
                  Read Our Full Health Standards
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="space-y-6 lg:col-span-7">
                {/* Individual Logged Veterinary Records */}
                <div className="rounded-[22px] border border-ink/12 bg-white/85 p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-burnt-orange" aria-hidden="true" />
                      <h3 className="font-serif text-2xl font-normal text-ink">
                        {puppy.name}&apos;s Veterinary Log
                      </h3>
                    </div>
                    <span className="rounded-full bg-cream px-3 py-1 text-[11px] font-medium text-ink/72">
                      {puppy.healthRecords.length > 0
                        ? `${puppy.healthRecords.length} logged records`
                        : "Updated live as completed"}
                    </span>
                  </div>

                  {puppy.healthRecords.length === 0 ? (
                    <p className="mt-4 rounded-xl border border-ink/10 bg-cream/65 p-4 text-sm leading-relaxed text-ink/78">
                      Individual vaccination, deworming, and licensed veterinary examination dates
                      for {puppy.name} are posted here as each milestone is completed and verified
                      by our veterinarian.
                    </p>
                  ) : (
                    <ul className="mt-5 divide-y divide-ink/12 text-sm">
                      {puppy.healthRecords.map((rec) => (
                        <li
                          key={rec.id}
                          className="flex flex-wrap items-baseline justify-between gap-4 py-3.5"
                        >
                          <div>
                            <p className="font-semibold text-ink">{rec.title}</p>
                            <p className="mt-0.5 text-xs capitalize text-ink/68">
                              {rec.recordType.replace("_", " ")}
                              {rec.veterinarian ? ` · ${rec.veterinarian}` : ""}
                              {rec.nextDueDate
                                ? ` · Next due ${formatDisplayDate(rec.nextDueDate)}`
                                : ""}
                            </p>
                            {rec.notes ? (
                              <p className="mt-1 text-xs text-ink/75">{rec.notes}</p>
                            ) : null}
                          </div>
                          <span className="shrink-0 rounded-full border border-ink/12 bg-cream px-3 py-1 text-xs font-medium text-ink tabular-ledger">
                            {formatDisplayDate(rec.recordDate)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {puppy.publicDocuments.length > 0 ? (
                    <div className="mt-5 flex flex-wrap gap-3 border-t border-ink/12 pt-5">
                      {puppy.publicDocuments.map((doc) => (
                        <a
                          key={doc.id}
                          href={`/api/documents/${doc.id}/download`}
                          className="inline-flex items-center gap-2 rounded-full border border-burnt-orange/35 bg-burnt-orange/8 px-4 py-2 text-xs font-semibold text-burnt-orange-text transition-colors hover:bg-burnt-orange hover:text-white"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          {doc.title}
                        </a>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Standard 4-Part House Veterinary Protocol */}
                <div className="grid gap-3.5 sm:grid-cols-2">
                  {VET_PROTOCOL_STEPS.map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-ink/10 bg-cream-elevated p-5"
                    >
                      <span
                        aria-hidden="true"
                        className="inline-block h-1.5 w-7 rounded-full bg-burnt-orange/75"
                      />
                      <h4 className="mt-2.5 text-sm font-semibold text-ink">{item.title}</h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink/74">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </EditorialReveal>
        </section>

        {/* CHAPTER 04 — Everything Included & Travel Options */}
        <section id="go-home" className="scroll-mt-36 mt-20 border-t border-ink/15 pt-16 sm:pt-20">
          <EditorialReveal>
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
              <div className="space-y-8 lg:col-span-7">
                <div>
                  <p className="kicker text-burnt-orange-text">Go-Home Preparation</p>
                  <h2 className="type-headline mt-2 font-normal text-ink">
                    Included With <span className="italic font-light">{puppy.name}</span>
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/78">
                    Every detail is thoughtfully prepared so {puppy.name}&apos;s arrival in your
                    home feels calm, seamless, and supported from day one.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {settings.includedWithPuppy.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-3.5 rounded-2xl border border-ink/10 bg-white/85 p-4"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-cream">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <p className="text-sm leading-snug font-medium text-ink/90">{item}</p>
                    </div>
                  ))}
                </div>

                {/* Delivery & Travel Options */}
                {settings.deliveryOptions.length > 0 ? (
                  <div className="rounded-[22px] border border-ink/12 bg-cream-elevated p-6 sm:p-7">
                    <div className="flex items-center gap-2">
                      <Plane className="h-4 w-4 text-burnt-orange" aria-hidden="true" />
                      <h3 className="font-serif text-2xl font-normal text-ink">
                        Pickup &amp; Safe Travel Options
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs text-ink/68">
                      We never ship puppies unattended in cargo. Every travel arrangement is
                      hand-coordinated directly with your family.
                    </p>
                    <ul className="mt-4 space-y-2.5 text-sm text-ink/85">
                      {settings.deliveryOptions.map((opt) => (
                        <li
                          key={opt.id}
                          className="rounded-xl border border-ink/8 bg-white/75 px-4 py-3.5"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-semibold text-ink">{opt.title}</span>
                            {opt.estimatedCost ? (
                              <span className="text-xs font-medium text-burnt-orange-text tabular-ledger">
                                {opt.estimatedCost}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-ink/74">
                            {opt.description}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <div className="space-y-4 lg:col-span-5">
                <EditorialImageReveal className="overflow-hidden rounded-[22px] border border-ink/12 bg-cream-subtle">
                  <EditorialPhoto
                    editorialSrc="/images/editorial/go-home-day.jpg"
                    altText="Luxury travel carrier and thoughtfully prepared go-home essentials for an American Chihuahua puppy"
                    aspectRatio="4:5"
                    width={900}
                    sizes="(max-width: 1024px) 100vw, 40vw"
                  />
                </EditorialImageReveal>
                <p className="text-xs text-ink/65">
                  Go-home day atmosphere · Complete transition dossier &amp; familiar nursery scent
                  blanket accompany every companion.
                </p>
              </div>
            </div>
          </EditorialReveal>
        </section>

        {/* CHAPTER 05 — Placement Journey, Companion FAQ & Direct Concierge */}
        <section
          id="placement-journey"
          className="scroll-mt-36 mt-20 border-t border-ink/15 pt-16 sm:pt-20"
        >
          <EditorialReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="kicker text-burnt-orange-text">Placement Process</p>
                <h2 className="type-headline mt-2 font-normal text-ink">
                  Bringing <span className="italic font-light">{puppy.name} Home</span>
                </h2>
              </div>
              <Link
                href="/placement-process"
                className="editorial-link text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text"
              >
                Full Placement Guide
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* 4-Step Horizontal Roadmap */}
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PLACEMENT_JOURNEY_STEPS.map((item) => (
                <div
                  key={item.title}
                  className="flex flex-col justify-between rounded-[20px] border border-ink/12 bg-white/85 p-6"
                >
                  <div>
                    <span
                      aria-hidden="true"
                      className="inline-block h-1.5 w-7 rounded-full bg-burnt-orange/75"
                    />
                    <h3 className="mt-3 font-serif text-xl font-normal text-ink">{item.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-ink/76">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Interactive FAQ + Concierge Contact Card */}
            <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <p className="kicker text-ink/65">Common Questions About {puppy.name}</p>
                <div className="mt-4">
                  <CompanionFaqList items={companionFaqs} />
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-[24px] bg-ink p-7 text-cream shadow-[0_28px_64px_-28px_rgba(17,17,17,0.45)] sm:p-8">
                  <div className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-cream/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-cream">
                    <Heart className="h-3 w-3 text-burnt-orange" aria-hidden="true" />
                    Personal Breeder Concierge
                  </div>
                  <h3 className="mt-4 font-serif text-3xl leading-[1.1] font-normal text-cream">
                    Interested in <span className="italic font-light">{puppy.name}?</span>
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-cream/78">
                    Every placement starts with a genuine, pressure-free conversation. We personally
                    reply {settings.responseTime.toLowerCase()}.
                  </p>

                  <div className="mt-6 flex flex-col gap-2.5">
                    <Button asChild size="lg" className="w-full">
                      <Link
                        href={`/apply?puppy=${puppy.id}&name=${encodeURIComponent(puppy.name)}`}
                      >
                        Start an Inquiry for {puppy.name}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="lg"
                      variant="outline"
                      className="w-full border-cream/25 bg-cream/8 text-cream hover:bg-cream/18 hover:text-cream"
                    >
                      <Link
                        href={`/apply?tab=application&puppy=${puppy.id}&name=${encodeURIComponent(puppy.name)}`}
                      >
                        Complete Family Application
                      </Link>
                    </Button>
                  </div>

                  {hasRealPhone || hasRealEmail ? (
                    <div className="mt-6 space-y-2 border-t border-cream/15 pt-5 text-xs text-cream/78">
                      {hasRealPhone ? (
                        <a
                          href={`tel:${settings.phone}`}
                          className="flex items-center gap-2.5 transition-colors hover:text-cream"
                        >
                          <Phone className="h-3.5 w-3.5 text-burnt-orange" aria-hidden="true" />
                          <span>{settings.phone}</span>
                        </a>
                      ) : null}
                      {hasRealEmail ? (
                        <a
                          href={`mailto:${settings.email}`}
                          className="flex items-center gap-2.5 transition-colors hover:text-cream"
                        >
                          <Mail className="h-3.5 w-3.5 text-burnt-orange" aria-hidden="true" />
                          <span>{settings.email}</span>
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </EditorialReveal>
        </section>

        {/* Real Related Puppies */}
        {relatedPuppies.length > 0 ? (
          <EditorialReveal className="mt-24 border-t border-ink/18 pt-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="kicker text-ink/72">Continue Exploring</p>
                <h2 className="type-headline mt-2 font-normal text-ink">
                  More Companions from <span className="italic font-light">Our Nursery</span>
                </h2>
              </div>
              <Link
                href="/puppies"
                className="editorial-link text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text"
              >
                View Full Catalogue
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-10 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
              {relatedPuppies.map((rel, idx) => (
                <PuppyCard key={rel.id} puppy={rel} index={idx} />
              ))}
            </div>
          </EditorialReveal>
        ) : null}
      </div>

      {/* Mobile Sticky Quick-Inquiry Bar */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-ink/14 bg-cream/94 px-4 pt-3 shadow-[0_-10px_30px_-14px_rgba(17,17,17,0.2)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-serif text-lg font-medium text-ink">{puppy.name}</p>
            <p className="truncate text-xs text-ink/68">
              {puppy.feeEnabled && puppy.placementFeeCents !== null
                ? formatCurrencyCents(puppy.placementFeeCents)
                : `${age} · ${coatLabel}`}
            </p>
          </div>
          <Button asChild size="md" className="shrink-0">
            <Link href={`/apply?puppy=${puppy.id}&name=${encodeURIComponent(puppy.name)}`}>
              Inquire
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
