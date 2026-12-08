import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  EditorialImageReveal,
  LineMaskHeading,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/EditorialMotion";
import { getApprovedTestimonials } from "@/features/site/service";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { Button } from "@/components/ui/Button";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Genuine Family Experiences",
  description:
    "Verified, consent-approved reflections from families who have welcomed a Chichilicious Chihuahua companion.",
  path: "/family-experiences",
});

export default async function FamilyExperiencesPage() {
  const testimonials = await getApprovedTestimonials();
  const siteUrl = getSiteUrl();
  const breadcrumbNode = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Family Experiences", path: "/family-experiences" },
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbNode.itemListElement,
      },
      ...(testimonials.length > 0
        ? [
            {
              "@type": "LocalBusiness",
              "@id": `${siteUrl}/#organization`,
              name: "Chichilicious Puppies",
              url: siteUrl,
              review: testimonials.map((t) => ({
                "@type": "Review",
                author: { "@type": "Person", name: t.familyName },
                reviewBody: t.quote,
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="mx-auto max-w-[90rem] px-5 py-14 sm:px-8 sm:py-22 lg:px-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="grid gap-8 border-b border-ink/18 pb-12 lg:grid-cols-12 lg:items-end lg:pb-16">
        <div className="lg:col-span-7">
          <p className="kicker text-ink/72">Verified Families Only</p>
          <LineMaskHeading as="h1" className="type-display mt-3 font-normal text-ink">
            Genuine Family <span className="italic font-light">Experiences</span>
          </LineMaskHeading>
        </div>
        <div className="lg:col-span-5">
          <p className="type-lead prose-editorial text-ink/82">
            Every reflection shared here comes directly from a real family with verified written
            consent. We never publish anonymous or fabricated reviews.
          </p>
        </div>
      </div>

      {testimonials.length === 0 ? (
        <div className="mt-14 grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="grid gap-5 sm:grid-cols-12 lg:col-span-6">
            <div className="sm:col-span-7">
              <EditorialImageReveal
                priority
                className="overflow-hidden rounded-[6px] bg-cream-subtle"
              >
                <EditorialPhoto
                  editorialSrc="/images/editorial/family-bond.jpg"
                  altText="Chocolate-and-tan Chihuahua curled contentedly in a person's lap on an oatmeal linen sofa"
                  aspectRatio="3:4"
                  width={900}
                  priority
                  sizes="(max-width: 1024px) 60vw, 30vw"
                />
              </EditorialImageReveal>
            </div>
            <div className="sm:col-span-5 sm:mt-10">
              <EditorialImageReveal className="overflow-hidden rounded-[6px] bg-cream-subtle">
                <EditorialPhoto
                  editorialSrc="/images/editorial/garden-companion.jpg"
                  altText="Smooth-coat Chihuahua standing gracefully on a sunlit limestone garden path"
                  aspectRatio="3:4"
                  width={700}
                  sizes="(max-width: 1024px) 45vw, 22vw"
                />
              </EditorialImageReveal>
            </div>
          </div>
          <div className="space-y-5 lg:col-span-6 lg:pl-6">
            <p className="kicker text-ink/72">Authenticity First</p>
            <h2 className="type-headline font-normal text-ink">
              Family stories <span className="italic font-light">coming soon</span>.
            </h2>
            <p className="prose-editorial text-base leading-relaxed text-ink/82">
              Approved family notes appear here strictly after they are entered and consent-verified
              by the breeder. We are always glad to discuss our program openly and share references
              during a personal conversation.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Button asChild size="lg">
                <Link href="/apply">
                  Start a Conversation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/puppies">View Available Puppies</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <StaggerGroup className="mt-12 grid gap-12 md:grid-cols-2">
          {testimonials.map((t) => (
            <StaggerItem
              key={t.id}
              className="flex flex-col justify-between border-t border-ink/18 pt-8"
            >
              <div>
                <span className="font-serif text-5xl leading-none text-burnt-orange-text/60">
                  &ldquo;
                </span>
                <p className="mt-2 font-serif text-2xl leading-[1.35] font-light text-ink sm:text-[1.75rem]">
                  {t.quote}
                </p>
              </div>
              <footer className="mt-8 flex items-baseline justify-between gap-4 border-t border-ink/12 pt-4 text-sm text-ink/78">
                <div>
                  <p className="font-medium text-ink">{t.familyName}</p>
                  <p>
                    {t.location}
                    {t.puppyName ? ` · Family of ${t.puppyName}` : ""}
                  </p>
                </div>
              </footer>
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}
    </div>
  );
}
