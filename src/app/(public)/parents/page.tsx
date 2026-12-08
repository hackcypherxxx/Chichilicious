import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPublicParents } from "@/features/parents/service";
import { StaggerGroup, StaggerItem } from "@/components/motion/EditorialMotion";
import { EditorialMotionHero, type MotionHeroFrame } from "@/components/public/EditorialMotionHero";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Meet the Parents",
  description:
    "Meet the sires and dams of Chichilicious Puppies, including smooth and long-coat American Chihuahua lines, adult weights, biographies, and documented veterinary health clearances.",
  path: "/parents",
});

const PARENTS_HERO_FRAMES: MotionHeroFrame[] = [
  {
    src: "/images/editorial/parent-meadow.jpg",
    alt: "Adult fawn smooth-coat American Chihuahua standing attentively on a sunlit limestone terrace",
    chapter: "Foundation Lines · Balanced Structure",
    focalPos: "50% 40%",
  },
  {
    src: "/images/editorial/garden-companion.jpg",
    alt: "Poised American Chihuahua enjoying quiet morning sunlight in an editorial courtyard garden",
    chapter: "Temperament First · Sound & Confident",
    focalPos: "50% 42%",
  },
  {
    src: "/images/editorial/philosophy-home.jpg",
    alt: "Chihuahua family companions resting calmly inside a sunlit linen living room",
    chapter: "Beloved Companions · Raised Inside Our Home",
    focalPos: "50% 46%",
  },
];

export default async function ParentsPage() {
  const parents = await getPublicParents();
  const sires = parents.filter((p) => p.sex === "male");
  const dams = parents.filter((p) => p.sex === "female");

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Meet the Parents", path: "/parents" },
  ]);

  return (
    <div className="mx-auto max-w-[90rem] px-5 pt-6 pb-20 sm:px-8 sm:pt-8 sm:pb-24 lg:px-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <EditorialMotionHero
        kicker="Our Breeding Foundation"
        titleLead="Meet the"
        titleItalic="Parents"
        description="Every companion begins with the soundness, gentle temperament, and verified wellness of its mother and father. Titles, registration numbers, and veterinary clearances appear strictly when entered and verified by our breeder."
        frames={PARENTS_HERO_FRAMES}
        statusPill="Health-tested · Home companions"
        liveMetrics={[
          { label: "Sires", value: String(sires.length) },
          { label: "Dams", value: String(dams.length) },
        ]}
        primaryAction={{ label: "View Sires & Dams", href: "#parents-roster", isAnchor: true }}
        secondaryAction={{ label: "Explore Available Puppies", href: "/puppies" }}
      />

      <div id="parents-roster" className="scroll-mt-28">
        {parents.length === 0 ? (
          <div className="py-16">
            <p className="font-serif text-3xl text-ink">Parent profiles are being prepared.</p>
            <p className="mt-2 text-sm text-ink/78">
              Check back soon or reach out directly with questions about our breeding lines.
            </p>
          </div>
        ) : (
          <div className="mt-16 space-y-24">
            {[
              { title: "Our Sires", subtitle: "Fathers", list: sires },
              { title: "Our Dams", subtitle: "Mothers", list: dams },
            ].map(
              (group) =>
                group.list.length > 0 && (
                  <section key={group.title}>
                    <div className="mb-10 flex items-baseline justify-between border-b border-ink/14 pb-4">
                      <h2 className="font-serif text-4xl font-normal text-ink">{group.title}</h2>
                      <span className="kicker text-ink/72">{group.subtitle}</span>
                    </div>
                    <StaggerGroup className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
                      {group.list.map((parent, idx) => (
                        <StaggerItem
                          key={parent.id}
                          className={
                            idx % 2 === 1
                              ? "puppy-card-hover flex flex-col overflow-hidden rounded-[6px] border border-ink/15 bg-cream-elevated lg:mt-10"
                              : "puppy-card-hover flex flex-col overflow-hidden rounded-[6px] border border-ink/15 bg-cream-elevated"
                          }
                        >
                          <EditorialPhoto
                            publicId={parent.primaryPhoto?.publicId}
                            altText={
                              parent.primaryPhoto?.altText ||
                              `${parent.name} — ${parent.coatColor} Chihuahua`
                            }
                            aspectRatio="4:5"
                            width={640}
                            focalX={parent.primaryPhoto?.focalX}
                            focalY={parent.primaryPhoto?.focalY}
                            isSample={parent.isSample}
                            placeholderLabel={
                              parent.isSample
                                ? "Sample parent profile — replace in Admin"
                                : "Photo coming soon"
                            }
                          />
                          <div className="flex flex-1 flex-col p-7">
                            <h3 className="font-serif text-3xl font-normal text-ink">
                              {parent.name}
                            </h3>
                            {parent.registeredName ? (
                              <p className="mt-1 text-xs text-ink/72">{parent.registeredName}</p>
                            ) : null}
                            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-ink/14 pt-4 text-sm">
                              <div>
                                <dt className="kicker text-ink/72">Coat</dt>
                                <dd className="mt-0.5 font-medium text-ink">
                                  {parent.coatType === "long" ? "Long Coat" : "Smooth Coat"}
                                </dd>
                              </div>
                              <div>
                                <dt className="kicker text-ink/72">Color</dt>
                                <dd className="mt-0.5 font-medium text-ink">{parent.coatColor}</dd>
                              </div>
                              {parent.weightLbs ? (
                                <div>
                                  <dt className="kicker text-ink/72">Weight</dt>
                                  <dd className="mt-0.5 font-medium text-ink">
                                    {parent.weightLbs} lbs
                                  </dd>
                                </div>
                              ) : null}
                              <div>
                                <dt className="kicker text-ink/72">Clearances</dt>
                                <dd className="mt-0.5 font-medium text-ink">
                                  {parent.clearances.length} on file
                                </dd>
                              </div>
                            </dl>
                            <div className="mt-auto pt-6">
                              <Link
                                href={`/parents/${parent.slug}`}
                                className="editorial-link text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text"
                              >
                                View Profile &amp; Clearances
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            </div>
                          </div>
                        </StaggerItem>
                      ))}
                    </StaggerGroup>
                  </section>
                )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
