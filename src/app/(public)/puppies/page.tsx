import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPublicPuppies } from "@/features/puppies/service";
import { getPublicUpcomingLitters } from "@/features/parents/service";
import { EditorialImageReveal } from "@/components/motion/EditorialMotion";
import { EditorialMotionHero, type MotionHeroFrame } from "@/components/public/EditorialMotionHero";
import { PuppyFilterGrid } from "@/components/public/PuppyFilterGrid";
import { WaitlistForm } from "@/components/public/WaitlistForm";
import { Button } from "@/components/ui/Button";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { formatDisplayDate } from "@/lib/utils";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Available Chihuahua Puppies",
  description:
    "View currently available, reserved, and recently placed American Chihuahua puppies with transparent status labels, smooth and long coats, and up-to-date nursery availability.",
  path: "/puppies",
});

const CATALOGUE_HERO_FRAMES: MotionHeroFrame[] = [
  {
    src: "/images/editorial/hero-chihuahua.jpg",
    alt: "Fawn smooth-coat American Chihuahua seated gracefully on Belgian linen in morning window light",
    chapter: "Morning Light · Smooth Coat Lines",
    focalPos: "55% 42%",
  },
  {
    src: "/images/editorial/nursery-basket.jpg",
    alt: "Young Chihuahua littermates resting peacefully together in a woven seagrass nursery basket",
    chapter: "The Nursery · Littermates at Rest",
    focalPos: "50% 48%",
  },
  {
    src: "/images/editorial/hero-longcoat.jpg",
    alt: "Cream-and-fawn long-coat American Chihuahua seated poised in sunlit travertine warmth",
    chapter: "Long Coat · Balanced Expression",
    focalPos: "52% 38%",
  },
  {
    src: "/images/editorial/family-bond.jpg",
    alt: "Home-raised Chihuahua companion curled comfortably on an oatmeal linen sofa",
    chapter: "Home Raised · Calm Companion Temperament",
    focalPos: "50% 44%",
  },
];

export default async function PuppiesPage() {
  const [{ puppies, lastUpdated }, upcomingLitters] = await Promise.all([
    getPublicPuppies({ statuses: ["available", "reserved", "placed", "upcoming"] }),
    getPublicUpcomingLitters(),
  ]);

  const availableCount = puppies.filter((p) => p.status === "available").length;
  const reservedCount = puppies.filter((p) => p.status === "reserved").length;

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Available Puppies", path: "/puppies" },
  ]);

  return (
    <div className="mx-auto max-w-[90rem] px-5 pt-6 pb-20 sm:px-8 sm:pt-8 sm:pb-24 lg:px-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {/* Cinematic Living Motion-Picture Hero */}
      <EditorialMotionHero
        kicker={`Nursery Catalogue · Updated ${formatDisplayDate(lastUpdated)}`}
        titleLead="Available"
        titleItalic="Puppies"
        description="Every companion below is individually photographed in our home and synced live with our nursery records. Browse smooth and long-coat American Chihuahuas with honest availability and complete veterinary transparency."
        frames={CATALOGUE_HERO_FRAMES}
        statusPill="Home-raised · Vet cleared"
        liveMetrics={[
          { label: "Available", value: String(availableCount) },
          ...(reservedCount > 0 ? [{ label: "Reserved", value: String(reservedCount) }] : []),
          { label: "Listed", value: String(puppies.length) },
        ]}
        primaryAction={
          puppies.length > 0
            ? { label: "Explore Companions", href: "#catalogue", isAnchor: true }
            : { label: "Join Priority Waitlist", href: "#waitlist", isAnchor: true }
        }
        secondaryAction={{ label: "Early Family Application", href: "/apply" }}
      />

      <div id="catalogue" className="mt-12 scroll-mt-28 sm:mt-16">
        {puppies.length > 0 ? (
          <PuppyFilterGrid puppies={puppies} />
        ) : (
          <div id="waitlist" className="grid gap-14 border-t border-ink/18 pt-14 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <p className="kicker text-ink/72">Current Status</p>
              <h2 className="font-serif text-4xl leading-[1.08] font-normal text-ink">
                No puppies are <span className="italic font-light">available right now</span>.
              </h2>
              <p className="prose-editorial text-base leading-relaxed text-ink/85">
                All recent companions have been thoughtfully placed, or our next planned pairings
                have not yet arrived. Explore upcoming litters or submit an early application to
                introduce your family.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Button asChild>
                  <Link href="/upcoming-litters">
                    Upcoming Litters ({upcomingLitters.length})
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/apply">Early Family Application</Link>
                </Button>
              </div>

              <div className="pt-3">
                <EditorialImageReveal className="overflow-hidden rounded-[12px] bg-cream-subtle">
                  <EditorialPhoto
                    editorialSrc="/images/editorial/nursery-basket.jpg"
                    altText="Two young Chihuahua littermates sleeping peacefully in a woven seagrass basket lined with unbleached ivory linen"
                    aspectRatio="4:3"
                    width={800}
                    sizes="(max-width: 1024px) 100vw, 40vw"
                  />
                </EditorialImageReveal>
                <p className="mt-2.5 text-xs text-ink/72">
                  Editorial nursery atmosphere · Not an available puppy listing.
                </p>
              </div>
            </div>
            <div className="lg:col-span-7">
              <WaitlistForm />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
