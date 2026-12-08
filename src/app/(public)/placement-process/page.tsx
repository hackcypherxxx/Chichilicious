import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  EditorialImageReveal,
  EditorialReveal,
  LineMaskHeading,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/EditorialMotion";
import { getSiteSettings } from "@/features/site/service";
import { Button } from "@/components/ui/Button";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { formatCurrencyCents } from "@/lib/utils";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Placement Process, Fees & Delivery",
  description:
    "Clear, step-by-step placement process, transparent placement fee and deposit terms, what is included with every puppy, and safe pickup or in-cabin flight escort options.",
  path: "/placement-process",
});

export default async function PlacementProcessPage() {
  const settings = await getSiteSettings();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Placement Process", path: "/placement-process" },
  ]);

  return (
    <div className="mx-auto max-w-[90rem] px-5 py-14 sm:px-8 sm:py-22 lg:px-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <div className="grid gap-8 border-b border-ink/18 pb-12 lg:grid-cols-12 lg:items-end lg:pb-16">
        <div className="lg:col-span-7">
          <p className="kicker text-ink/72">Clear &amp; Unhurried</p>
          <LineMaskHeading as="h1" className="type-display mt-3 font-normal text-ink">
            Our Placement <span className="italic font-light">Process</span>
          </LineMaskHeading>
        </div>
        <div className="lg:col-span-5">
          <p className="type-lead prose-editorial text-ink/82">
            Plain-spoken pricing, transparent deposit terms, and honest answers up front—never
            hidden behind a contact form.
          </p>
        </div>
      </div>

      <StaggerGroup className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: "Apply",
            body: "Complete our family application or send an inquiry. Tell us about your household, daily schedule, and what temperament fits your life.",
          },
          {
            title: "Conversation",
            body: "We speak personally by phone or video call to answer every question, introduce you to the puppy or parents, and confirm a great mutual fit.",
          },
          {
            title: "Reserve",
            body: "After approval, review our written placement contract and health guarantee before sending a reservation deposit.",
          },
          {
            title: "Go Home",
            body: "Stay connected with regular updates and weights until veterinary clearance, then arrange pickup or escorted travel.",
          },
        ].map((step) => (
          <StaggerItem
            key={step.title}
            className="space-y-3 border-t-2 border-burnt-orange/45 pt-6"
          >
            <h2 className="font-serif text-3xl font-normal text-ink">{step.title}</h2>
            <p className="text-sm leading-relaxed text-ink/82">{step.body}</p>
          </StaggerItem>
        ))}
      </StaggerGroup>

      <EditorialReveal className="mt-16 grid overflow-hidden rounded-[6px] border border-ink/15 bg-cream-elevated lg:grid-cols-12">
        <div className="p-7 sm:p-11 lg:col-span-6">
          <p className="kicker text-ink/72">Transparent Terms</p>
          <h2 className="mt-2 font-serif text-3xl font-normal text-ink">
            Placement Fees &amp; Deposit Terms
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink/90">
            {settings.placementFeeRangeNote}
          </p>
          {settings.defaultDepositCents ? (
            <p className="mt-3 text-sm font-medium text-ink">
              Standard Reservation Deposit: {formatCurrencyCents(settings.defaultDepositCents)}
            </p>
          ) : null}
          <p className="mt-4 text-sm leading-relaxed text-ink/78">{settings.depositTermsSummary}</p>
          <div className="mt-6">
            <Link
              href="/legal/deposit-policy"
              className="editorial-link text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text"
            >
              Read Deposit &amp; Refund Policy
            </Link>
          </div>
        </div>

        <div className="border-t border-ink/14 bg-cream/60 p-7 sm:p-11 lg:col-span-6 lg:border-t-0 lg:border-l">
          <p className="kicker text-ink/72">Included With Every Companion</p>
          <ul className="mt-5 divide-y divide-ink/12 text-sm text-ink/90">
            {settings.includedWithPuppy.map((item) => (
              <li key={item} className="flex items-start gap-3 py-3">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-burnt-orange"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </EditorialReveal>

      <EditorialReveal className="mt-16 border-t border-ink/18 pt-14">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6">
            <p className="kicker text-ink/72">Never Unaccompanied Cargo</p>
            <h2 className="type-headline mt-2 font-normal text-ink">
              Safe Pickup &amp; Travel Options
            </h2>
            <p className="prose-editorial mt-4 text-base leading-relaxed text-ink/82">
              Every puppy travels exclusively in the hands of family, our trusted in-cabin flight
              escort, or a private climate-controlled ground companion courier.
            </p>
          </div>
          <div className="lg:col-span-6">
            <EditorialImageReveal className="overflow-hidden rounded-[6px] border border-ink/12 bg-cream-subtle">
              <EditorialPhoto
                editorialSrc="/images/editorial/go-home-day.jpg"
                altText="Poised cream Chihuahua peeking calmly from a structured cream cabin travel carrier beside a ribbon-tied placement dossier"
                aspectRatio="16:10"
                width={1000}
                sizes="(max-width: 1024px) 100vw, 46vw"
              />
            </EditorialImageReveal>
          </div>
        </div>
        <StaggerGroup className="mt-12 grid gap-8 md:grid-cols-3">
          {settings.deliveryOptions.map((opt) => (
            <StaggerItem key={opt.id} className="space-y-3 border-t border-ink/18 pt-6">
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-8 rounded-full bg-burnt-orange/70"
              />
              <h3 className="font-serif text-2xl font-normal text-ink">{opt.title}</h3>
              <p className="text-sm leading-relaxed text-ink/82">{opt.description}</p>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </EditorialReveal>

      <div className="mt-14 flex flex-wrap gap-4">
        <Button asChild size="lg">
          <Link href="/apply">
            Start Your Application
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/faq">Frequently Asked Questions</Link>
        </Button>
      </div>
    </div>
  );
}
