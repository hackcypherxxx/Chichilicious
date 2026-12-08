import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  EditorialImageReveal,
  EditorialReveal,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/EditorialMotion";
import { EditorialMotionHero, type MotionHeroFrame } from "@/components/public/EditorialMotionHero";
import { getPublicUpcomingLitters } from "@/features/parents/service";
import { WaitlistForm } from "@/components/public/WaitlistForm";
import { WaitlistStatusBanner } from "@/components/public/WaitlistStatusBanner";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { formatDisplayDate } from "@/lib/utils";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Upcoming Litters & Waitlist",
  description:
    "View planned and expecting American Chihuahua litters and join our double opt-in notification waitlist.",
  path: "/upcoming-litters",
});

const LITTERS_HERO_FRAMES: MotionHeroFrame[] = [
  {
    src: "/images/editorial/nursery-basket.jpg",
    alt: "Young Chihuahua littermates sleeping peacefully in a linen-lined seagrass basket",
    chapter: "Intentional Pairings · Seasonal Arrivals",
    focalPos: "50% 48%",
  },
  {
    src: "/images/editorial/development-care.jpg",
    alt: "Early neurological stimulation and gentle daily handling in our home nursery",
    chapter: "Weeks 1–12 · Gentle Early Socialization",
    focalPos: "50% 42%",
  },
  {
    src: "/images/editorial/go-home-day.jpg",
    alt: "Thoughtfully prepared luxury travel carrier and go-home dossier for a Chihuahua puppy",
    chapter: "Go-Home Readiness · Thoughtful Placements",
    focalPos: "50% 45%",
  },
];

export default async function UpcomingLittersPage() {
  const litters = await getPublicUpcomingLitters();

  return (
    <div className="mx-auto max-w-[90rem] px-5 pt-6 pb-20 sm:px-8 sm:pt-8 sm:pb-24 lg:px-12">
      <WaitlistStatusBanner />

      <EditorialMotionHero
        kicker="Seasonal Nursery Calendar"
        titleLead="Upcoming"
        titleItalic="Litters"
        description="Because maternal rest and individualized home socialization come first, our litters are spaced intentionally across the year. Priority waitlist families hear from us personally before public announcements."
        frames={LITTERS_HERO_FRAMES}
        statusPill="Double opt-in · Priority notice"
        liveMetrics={[{ label: "Planned Pairings", value: String(litters.length) }]}
        primaryAction={{ label: "Join Priority Waitlist", href: "#waitlist-form", isAnchor: true }}
        secondaryAction={{ label: "See Available Now", href: "/puppies" }}
      />

      {/* Editorial Upcoming Litter Spreads (Photo + Complete Details) */}
      <div className="mt-12">
        {litters.length === 0 ? (
          <div className="rounded-[22px] border border-ink/14 bg-cream-elevated p-10 sm:p-12">
            <h2 className="font-serif text-3xl font-normal text-ink">
              No planned pairings announced right now
            </h2>
            <p className="mt-2 max-w-2xl text-base text-ink/78">
              Join our notification list below to hear from us as soon as our next seasonal pairing
              is confirmed.
            </p>
          </div>
        ) : (
          <StaggerGroup className="space-y-8">
            {litters.map((litter) => (
              <StaggerItem
                key={litter.id}
                className="overflow-hidden rounded-[24px] border border-ink/14 bg-cream-elevated shadow-[0_24px_60px_-36px_rgba(17,17,17,0.22)]"
              >
                <div className="grid lg:grid-cols-12">
                  {/* Small Puppy / Litter Portrait */}
                  <div className="relative bg-cream-subtle lg:col-span-4">
                    <EditorialPhoto
                      publicId={litter.primaryPhoto?.publicId}
                      altText={
                        litter.primaryPhoto?.altText ||
                        `${litter.name} — upcoming American Chihuahua litter`
                      }
                      aspectRatio="4:3"
                      width={800}
                      focalX={litter.primaryPhoto?.focalX ?? 0.5}
                      focalY={litter.primaryPhoto?.focalY ?? 0.45}
                      isSample={litter.isSample}
                      placeholderLabel="Litter portrait coming soon"
                      className="h-full w-full"
                      sizes="(max-width: 1024px) 100vw, 34vw"
                    />
                    <span className="glass-ink absolute top-4 left-4 inline-flex items-center gap-2 rounded-full border border-cream/20 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-cream">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full bg-burnt-orange"
                      />
                      {litter.status}
                    </span>
                  </div>

                  {/* Litter Details & Pairing Ledger */}
                  <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-8 lg:p-10">
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="kicker text-burnt-orange-text">Upcoming Nursery Pairing</p>
                          <h2 className="mt-1.5 font-serif text-3xl font-normal text-ink sm:text-4xl">
                            {litter.name}
                          </h2>
                        </div>
                        {litter.waitlistOpen ? (
                          <span className="rounded-full border border-burnt-orange/30 bg-burnt-orange/10 px-3.5 py-1 text-xs font-semibold text-burnt-orange-text">
                            Priority Waitlist Open
                          </span>
                        ) : (
                          <span className="rounded-full border border-ink/15 bg-cream px-3.5 py-1 text-xs font-medium text-ink/68">
                            Waitlist Full
                          </span>
                        )}
                      </div>

                      {litter.notes ? (
                        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink/82 sm:text-base">
                          {litter.notes}
                        </p>
                      ) : null}

                      <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-ink/12 py-6 text-sm sm:grid-cols-3">
                        <div>
                          <dt className="kicker text-ink/60">Sire · Father</dt>
                          <dd className="mt-1 font-medium text-ink">
                            {litter.sire ? (
                              <Link
                                href={`/parents/${litter.sire.slug}`}
                                className="editorial-link text-burnt-orange-text"
                              >
                                {litter.sire.name}
                              </Link>
                            ) : (
                              "To be announced"
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="kicker text-ink/60">Dam · Mother</dt>
                          <dd className="mt-1 font-medium text-ink">
                            {litter.dam ? (
                              <Link
                                href={`/parents/${litter.dam.slug}`}
                                className="editorial-link text-burnt-orange-text"
                              >
                                {litter.dam.name}
                              </Link>
                            ) : (
                              "To be announced"
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="kicker text-ink/60">Expected Arrival</dt>
                          <dd className="mt-1 font-medium text-ink">
                            {litter.expectedWhelpDate
                              ? formatDisplayDate(litter.expectedWhelpDate)
                              : "Seasonal TBD"}
                          </dd>
                        </div>
                        <div>
                          <dt className="kicker text-ink/60">Est. Go-Home</dt>
                          <dd className="mt-1 font-medium text-ink">
                            {litter.expectedGoHomeDate
                              ? formatDisplayDate(litter.expectedGoHomeDate)
                              : "10–12 weeks old"}
                          </dd>
                        </div>
                        {litter.expectedCoatTypes ? (
                          <div>
                            <dt className="kicker text-ink/60">Expected Coats</dt>
                            <dd className="mt-1 font-medium text-ink">
                              {litter.expectedCoatTypes}
                            </dd>
                          </div>
                        ) : null}
                        {litter.expectedColors ? (
                          <div>
                            <dt className="kicker text-ink/60">Expected Colors</dt>
                            <dd className="mt-1 font-medium text-ink">{litter.expectedColors}</dd>
                          </div>
                        ) : null}
                      </dl>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                      <p className="text-xs text-ink/65">
                        Approved waitlist families receive private portraits &amp; updates before
                        public release.
                      </p>
                      {litter.waitlistOpen ? (
                        <Link
                          href={`/apply?litter=${litter.id}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-burnt-orange px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-burnt-orange-hover"
                        >
                          Apply for This Litter
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : (
                        <a
                          href="#waitlist-form"
                          className="editorial-link text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text"
                        >
                          Join Future Notice List
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        )}
      </div>

      <div id="waitlist-form" className="scroll-mt-28">
        <EditorialReveal className="mt-16 grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-3 lg:col-span-5">
            <EditorialImageReveal className="overflow-hidden rounded-[12px] border border-ink/12 bg-cream-subtle">
              <EditorialPhoto
                editorialSrc="/images/editorial/nursery-basket.jpg"
                altText="Two young Chihuahua littermates sleeping peacefully inside a woven linen-lined seagrass basket"
                aspectRatio="4:3"
                width={900}
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </EditorialImageReveal>
            <p className="text-xs text-ink/72">
              Quiet home nursery atmosphere · Priority notifications sent before public release.
            </p>
          </div>
          <div className="lg:col-span-7">
            <WaitlistForm />
          </div>
        </EditorialReveal>
      </div>
    </div>
  );
}
