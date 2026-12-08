import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import {
  EditorialImageReveal,
  EditorialReveal,
  LineMaskHeading,
} from "@/components/motion/EditorialMotion";
import { getParentBySlug } from "@/features/parents/service";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { Button } from "@/components/ui/Button";
import { formatDisplayDate } from "@/lib/utils";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const parent = await getParentBySlug(slug);
  if (!parent) return { title: "Parent Not Found", robots: { index: false, follow: false } };
  return buildPageMetadata({
    title: `${parent.name} — ${parent.sex === "male" ? "Sire" : "Dam"} Profile`,
    description: `Meet ${parent.name}, ${parent.coatColor} ${parent.coatType}-coat American Chihuahua ${parent.sex === "male" ? "sire" : "dam"}, with documented veterinary health clearances.`,
    path: `/parents/${parent.slug}`,
  });
}

export default async function ParentProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const parent = await getParentBySlug(slug);
  if (!parent) notFound();

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Meet the Parents", path: "/parents" },
    { name: parent.name, path: `/parents/${parent.slug}` },
  ]);

  return (
    <div className="mx-auto max-w-[90rem] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <Link
        href="/parents"
        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Meet the Parents
      </Link>

      {/* Asymmetric Lookbook Split matching Puppy Profile editorial system */}
      <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:items-start">
        <div className="lg:sticky lg:top-28 lg:col-span-5">
          <EditorialImageReveal
            priority
            className="overflow-hidden rounded-[6px] border border-ink/15 bg-cream-elevated"
          >
            <EditorialPhoto
              publicId={parent.primaryPhoto?.publicId}
              altText={parent.primaryPhoto?.altText || `${parent.name} portrait`}
              aspectRatio="4:5"
              width={800}
              focalX={parent.primaryPhoto?.focalX}
              focalY={parent.primaryPhoto?.focalY}
              priority
              isSample={parent.isSample}
            />
          </EditorialImageReveal>
        </div>

        <div className="space-y-10 lg:col-span-7 lg:pl-6">
          <div>
            <p className="kicker text-ink/72">
              {parent.sex === "male" ? "Foundation Sire" : "Foundation Dam"}
            </p>
            <LineMaskHeading as="h1" className="type-display mt-2 font-normal text-ink">
              {parent.name}
            </LineMaskHeading>
            {parent.registeredName ? (
              <p className="mt-2 font-serif text-xl italic font-light text-ink/78">
                {parent.registeredName}
              </p>
            ) : null}
            {parent.titles ? (
              <p className="mt-3 inline-block rounded-full border border-ink/15 bg-cream-elevated px-3.5 py-1 text-xs font-medium text-burnt-orange-text">
                Titles: {parent.titles}
              </p>
            ) : null}
          </div>

          {parent.bio ? (
            <p className="type-lead prose-editorial text-ink/85">{parent.bio}</p>
          ) : null}

          {/* Hairline Tabular Dossier */}
          <dl className="grid grid-cols-2 gap-x-8 gap-y-5 border-y border-ink/18 py-7 text-sm sm:grid-cols-3">
            <div>
              <dt className="kicker text-ink/72">Coat Type</dt>
              <dd className="mt-1 font-medium text-ink">
                {parent.coatType === "long" ? "Long Coat" : "Smooth Coat"}
              </dd>
            </div>
            <div>
              <dt className="kicker text-ink/72">Color</dt>
              <dd className="mt-1 font-medium text-ink">{parent.coatColor}</dd>
            </div>
            {parent.weightLbs ? (
              <div>
                <dt className="kicker text-ink/72">Adult Weight</dt>
                <dd className="mt-1 font-medium text-ink tabular-ledger">{parent.weightLbs} lbs</dd>
              </div>
            ) : null}
            {parent.akcNumber ? (
              <div>
                <dt className="kicker text-ink/72">AKC Registration</dt>
                <dd className="mt-1 font-medium text-ink tabular-ledger">{parent.akcNumber}</dd>
              </div>
            ) : null}
          </dl>

          {/* Verified Health Clearances Ledger */}
          <EditorialReveal>
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-burnt-orange" aria-hidden="true" />
              <h2 className="font-serif text-3xl font-normal text-ink">
                Documented Health Clearances
              </h2>
            </div>

            {parent.clearances.length === 0 ? (
              <p className="mt-4 border-t border-ink/15 pt-5 text-sm leading-relaxed text-ink/78">
                No public clearance certificates have been entered for this profile yet. Health
                testing details appear here strictly after the breeder uploads verified test results
                and dates.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-ink/14 border-y border-ink/14 text-sm">
                {parent.clearances.map((c) => (
                  <li
                    key={c.id}
                    className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium capitalize text-ink">
                        {c.testType.replace("_", " ")} — {c.result}
                      </p>
                      <p className="text-xs text-ink/72">
                        Registry: {c.registry}
                        {c.certificateNumber ? ` · Cert #${c.certificateNumber}` : ""}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-ink/78 tabular-ledger">
                      Tested {formatDisplayDate(c.testedDate)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-8 flex flex-wrap gap-4">
              <Button asChild size="lg">
                <Link href="/upcoming-litters">
                  View Upcoming Litters
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/health-standards">Health Standards</Link>
              </Button>
            </div>
          </EditorialReveal>
        </div>
      </div>
    </div>
  );
}
