import type { Metadata } from "next";
import { getPublicPuppies } from "@/features/puppies/service";
import { getSiteSettings } from "@/features/site/service";
import { EditorialImageReveal, LineMaskHeading } from "@/components/motion/EditorialMotion";
import { ApplyTabs } from "@/components/public/ApplyTabs";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { getProvidedValue } from "@/lib/utils";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Apply or Inquire",
  description:
    "Send a quick inquiry or submit a family placement application to Chichilicious Puppies. No deposit is ever requested upfront.",
  path: "/apply",
});

export default async function ApplyPage() {
  const [{ puppies }, settings] = await Promise.all([
    getPublicPuppies({ statuses: ["available", "upcoming", "reserved"] }),
    getSiteSettings(),
  ]);

  const providedLocation = getProvidedValue(settings.locationDisplay);
  const providedPhone = getProvidedValue(settings.phone);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Apply or Inquire", path: "/apply" },
  ]);

  return (
    <div className="mx-auto max-w-[90rem] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <div className="grid gap-8 border-b border-ink/18 pb-14 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="kicker text-ink/72">Begin the Conversation</p>
          <LineMaskHeading as="h1" className="type-display mt-3 font-normal text-ink">
            Apply or <span className="italic font-light">Inquire</span>
          </LineMaskHeading>
        </div>
        <div className="lg:col-span-5">
          <p className="prose-editorial text-base leading-relaxed text-ink/85">
            Choose a quick inquiry for initial questions, or submit our family application if you
            are ready to be considered for a current or upcoming Chihuahua companion. We reply
            personally {settings.responseTime.toLowerCase()}.
          </p>
        </div>
      </div>

      <div className="mt-14 grid gap-14 lg:grid-cols-12">
        <div className="rounded-[20px] border border-ink/12 bg-white p-7 shadow-xs sm:p-10 lg:col-span-8">
          <ApplyTabs puppies={puppies.map((p) => ({ id: p.id, name: p.name, status: p.status }))} />
        </div>

        <aside className="space-y-8 lg:col-span-4">
          <EditorialImageReveal className="overflow-hidden rounded-[6px] border border-ink/14 bg-cream-subtle">
            <EditorialPhoto
              editorialSrc="/images/editorial/correspondence-desk.jpg"
              altText="Cream long-coat Chihuahua resting serenely beside a pale oak writing desk with stationery and tea"
              aspectRatio="4:3"
              focalY={0.58}
              width={800}
              sizes="(max-width: 1024px) 100vw, 32vw"
            />
          </EditorialImageReveal>

          <div>
            <p className="kicker text-ink/72">Direct Breeder Correspondence</p>
            <dl className="mt-4 divide-y divide-ink/18 border-y border-ink/18 text-sm">
              {providedLocation ? (
                <div className="flex justify-between gap-4 py-4">
                  <dt className="kicker text-ink/72">Location</dt>
                  <dd className="text-right font-medium text-ink">{providedLocation}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4 py-4">
                <dt className="kicker text-ink/72">Email</dt>
                <dd className="text-right font-medium text-ink">{settings.email}</dd>
              </div>
              {providedPhone ? (
                <div className="flex justify-between gap-4 py-4">
                  <dt className="kicker text-ink/72">Telephone</dt>
                  <dd className="text-right font-medium text-ink">{providedPhone}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4 py-4">
                <dt className="kicker text-ink/72">Reply</dt>
                <dd className="text-right font-medium text-ink">{settings.responseTime}</dd>
              </div>
              {settings.stateLicenseNumber ? (
                <div className="flex justify-between gap-4 py-4">
                  <dt className="kicker text-ink/72">License</dt>
                  <dd className="text-right font-medium text-ink">{settings.stateLicenseNumber}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          <div className="border-l-2 border-burnt-orange bg-cream-subtle/45 p-6 text-sm leading-relaxed text-ink/85">
            <p className="font-serif text-xl font-normal text-ink">Anti-Fraud Commitment</p>
            <p className="mt-2">
              We never request cryptocurrency, gift cards, or wire transfers to unverified third
              parties, and we never accept a deposit prior to a direct conversation and written
              agreement.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
