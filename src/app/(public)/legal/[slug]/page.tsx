import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { LineMaskHeading } from "@/components/motion/EditorialMotion";
import { getSiteSettings } from "@/features/site/service";
import { buildPageMetadata } from "@/lib/seo";

const LEGAL_PAGES = {
  privacy: {
    title: "Privacy Policy",
    defaultBody: [
      "We collect only the minimal contact and household information you voluntarily submit through our inquiry, application, or waitlist forms.",
      "Applicant personal information is strictly access-controlled, used solely to evaluate family placements and respond to your questions, never sold or shared with third-party data brokers, and permanently deletable upon written request.",
      "We use privacy-respecting analytics without cross-site advertising trackers. Email communications are sent through Brevo; marketing/waitlist lists require explicit double opt-in and include one-click unsubscribe links.",
    ],
  },
  terms: {
    title: "Terms of Use",
    defaultBody: [
      "All photographs, text, and editorial materials on this website are the original property of Chichilicious Puppies unless credited otherwise and may not be reproduced without written permission.",
      "Availability statuses shown on this site are updated directly from our nursery records; however, formal reservation of any puppy occurs solely upon application approval, direct conversation, and execution of a written Placement Agreement.",
    ],
  },
  "health-guarantee": {
    title: "Plain-Language Health Guarantee",
    defaultBody: [
      "Every puppy leaves our home with a licensed veterinary wellness certificate, age-appropriate immunizations, and documented preventative care.",
      "[OWNER TO CONFIRM SPECIFIC WARRANTY DURATION AND TERMS WITH LEGAL COUNSEL]: Typically covers initial veterinary wellness verification within 72 hours of go-home and congenital/hereditary conditions for the agreed guarantee period, with remedies clearly stated in the signed Placement Agreement.",
      "Lifetime Return Commitment: If at any time during the dog's life you are unable to care for them, please contact us first—we welcome our dogs back or assist personally with safe rehoming.",
    ],
  },
  "deposit-policy": {
    title: "Deposit & Refund Policy",
    defaultBody: [
      "A reservation deposit is accepted ONLY after your family application has been approved and we have spoken directly.",
      "Deposits apply in full toward the agreed placement fee. [OWNER TO SPECIFY EXACT DEPOSIT AMOUNT, TRANSFERABILITY TO A FUTURE LITTER, AND REFUND CONDITIONS WITH LEGAL COUNSEL].",
      "If for any veterinary reason a reserved puppy is unable to be placed, your deposit is refunded promptly in full or transferred to another litter at your choice.",
    ],
  },
  "delivery-policy": {
    title: "Delivery & Pickup Policy",
    defaultBody: [
      "We offer three safe go-home methods: (1) Scheduled in-person pickup, (2) In-cabin flight nanny escort accompanying your puppy inside the airplane cabin to your nearest major airport, or (3) Vetted, climate-controlled private ground courier.",
      "We NEVER ship puppies as unaccompanied airline cargo under any circumstances.",
      "All travel arrangements are scheduled only after final veterinary clearance and age/weight readiness are confirmed.",
    ],
  },
} as const;

type LegalSlug = keyof typeof LEGAL_PAGES;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = LEGAL_PAGES[slug as LegalSlug];
  if (!page) return { title: "Policy Not Found", robots: { index: false, follow: false } };
  return buildPageMetadata({
    title: page.title,
    description: page.defaultBody[0],
    path: `/legal/${slug}`,
  });
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = LEGAL_PAGES[slug as LegalSlug];
  if (!page) notFound();

  const settings = await getSiteSettings();

  const customFieldMap: Record<LegalSlug, string | null> = {
    privacy: settings.privacyPolicyMd,
    terms: settings.termsMd,
    "health-guarantee": settings.healthGuaranteeMd,
    "deposit-policy": settings.depositPolicyMd,
    "delivery-policy": settings.deliveryPolicyMd,
  };

  const customContent = customFieldMap[slug as LegalSlug];
  const paragraphs = customContent ? customContent.split(/\n{2,}/) : page.defaultBody;

  return (
    <div className="mx-auto max-w-[90rem] px-5 py-14 sm:px-8 sm:py-22 lg:px-12">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Return Home
      </Link>

      <div className="mt-8 grid gap-12 lg:grid-cols-12 lg:items-start">
        <div className="lg:sticky lg:top-28 lg:col-span-4">
          <p className="kicker text-ink/72">Policies &amp; Transparency</p>
          <LineMaskHeading as="h1" className="type-headline mt-3 font-normal text-ink">
            {page.title}
          </LineMaskHeading>
          <div className="mt-6 border-l-2 border-warning bg-warning-surface px-4 py-3.5 text-xs leading-relaxed text-ink">
            <strong>Owner Review Notice:</strong> {settings.legalDisclaimer}
          </div>
        </div>

        <article className="space-y-6 border-t border-ink/18 pt-8 lg:col-span-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
          {paragraphs.map((para, idx) => (
            <p key={idx} className="prose-editorial text-base leading-[1.78] text-ink/88">
              {para}
            </p>
          ))}
        </article>
      </div>
    </div>
  );
}
