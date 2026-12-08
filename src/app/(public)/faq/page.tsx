import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EditorialImageReveal, LineMaskHeading } from "@/components/motion/EditorialMotion";
import { FaqAccordion, type FaqItem } from "@/components/public/FaqAccordion";
import { Button } from "@/components/ui/Button";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { getSiteSettings } from "@/features/site/service";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Frequently Asked Questions",
  description:
    "Clear answers about Chihuahua placement fees, deposits, veterinary health guarantees, home visits, safe delivery options, and our lifetime return policy.",
  path: "/faq",
});

export default async function FaqPage() {
  const settings = await getSiteSettings();

  const items: FaqItem[] = [
    {
      id: "cost",
      question: "How are placement fees structured, and what is included?",
      answer: `${settings.placementFeeRangeNote} Every placement includes a licensed veterinary wellness examination, age-appropriate vaccinations and deworming documentation, microchipping, our written health guarantee and placement contract, starter nutrition and comfort blanket, and lifetime breeder support.`,
    },
    {
      id: "deposit",
      question: "How do reservation deposits and refunds work?",
      answer: `${settings.depositTermsSummary} We never ask for a deposit prior to approving your family application and speaking with you directly. Full transferability and refund terms are stated clearly on our Deposit & Refund Policy page and in your written agreement.`,
    },
    {
      id: "delivery",
      question: "What are the pickup and travel options? Do you ship puppies in cargo?",
      answer:
        "We never ship puppies as unaccompanied airline cargo. Families are welcome to arrange in-person pickup by appointment, coordinate a vetted private ground transport courier, or utilize an in-cabin flight nanny who keeps your puppy safely beside them throughout the flight.",
    },
    {
      id: "visits",
      question: "Can we visit your home or meet our puppy beforehand?",
      answer:
        "Protecting young, unvaccinated puppies from parvovirus and contagious illness is our highest priority. Prior to initial vaccinations, we host live video introductions so you can observe your puppy and parents in real time. Scheduled in-person appointments are arranged for approved families after veterinary clearance.",
    },
    {
      id: "size",
      question: "Do you breed 'teacup' or 'micro' Chihuahuas?",
      answer:
        "No. We do not use 'teacup,' 'micro,' or 'pocket' marketing labels, as extreme miniaturization compromises health and longevity. We breed healthy American Chihuahuas within sound breed-standard weight ranges and share honest expected adult weight estimates based on each puppy's growth curve and parents.",
    },
    {
      id: "rehome",
      question: "What happens if our circumstances change and we can no longer keep our dog?",
      answer:
        "A Chichilicious Chihuahua always has a safety net with us. If at any point in your dog's life you are unable to care for them, our placement agreement asks that you contact us first. We will unconditionally welcome the dog back into our home or work personally alongside you to ensure a safe, vetted rehoming—never a shelter.",
    },
  ];

  const breadcrumbNode = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "FAQ", path: "/faq" },
  ]);

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbNode.itemListElement,
      },
      {
        "@type": "FAQPage",
        mainEntity: items.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="mx-auto max-w-[90rem] px-5 py-14 sm:px-8 sm:py-22 lg:px-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-16">
        <div className="space-y-5 lg:sticky lg:top-28 lg:col-span-5">
          <p className="kicker text-ink/72">Straightforward Answers</p>
          <LineMaskHeading as="h1" className="type-display font-normal text-ink">
            Frequently Asked <span className="italic font-light">Questions</span>
          </LineMaskHeading>
          <p className="type-lead prose-editorial text-ink/82">
            Thoughtful families ask thorough questions. If you do not find what you are looking for,
            reach out directly—we typically respond {settings.responseTime.toLowerCase()}.
          </p>
          <div className="pt-2">
            <Button asChild size="lg">
              <Link href="/apply">
                Ask Us a Question
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="pt-4">
            <EditorialImageReveal className="overflow-hidden rounded-[6px] border border-ink/12 bg-cream-subtle">
              <EditorialPhoto
                editorialSrc="/images/editorial/correspondence-desk.jpg"
                altText="Cream long-coat Chihuahua resting on a woven linen cushion beside a pale oak writing desk with stationery and tea"
                aspectRatio="4:3"
                focalY={0.58}
                width={800}
                sizes="(max-width: 1024px) 100vw, 36vw"
              />
            </EditorialImageReveal>
          </div>
        </div>

        <div className="lg:col-span-7">
          <FaqAccordion items={items} />
        </div>
      </div>
    </div>
  );
}
