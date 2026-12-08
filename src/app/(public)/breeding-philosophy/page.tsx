import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  EditorialImageReveal,
  EditorialReveal,
  EditorialRule,
  LineMaskHeading,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/EditorialMotion";
import { ScrollParallaxFrame } from "@/components/motion/ScrollStory";
import { Button } from "@/components/ui/Button";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Our Breeding Philosophy",
  description:
    "How Chichilicious Puppies approaches American Chihuahua preservation: sound health, home socialization, honest sizing, and lifelong stewardship.",
  path: "/breeding-philosophy",
});

const PILLARS = [
  {
    title: "Health and Sound Structure First",
    body: "We evaluate parent dogs for cardiac health, patellar soundness, eye clarity, dental structure, and breed-relevant DNA panels. Color trends never override structural balance or longevity.",
  },
  {
    title: "Honest Adult Weight Expectations",
    body: "We do not breed for extreme miniaturization and never use misleading labels such as 'teacup,' 'micro,' or 'pocket.' American Chihuahuas naturally mature around 3.5 to 6 pounds; we share transparent parental weights and weekly growth charts so families know what to expect.",
  },
  {
    title: "Small, Unhurried Home Raising",
    body: "Puppies are whelped and raised inside our living quarters rather than in isolated outbuildings. Keeping our program intentionally small ensures every puppy receives daily gentle handling, calm exposure to household sounds, and individualized observation.",
  },
  {
    title: "Thoughtful Placement Over Speed",
    body: "We never place puppies through automated checkouts or first-come payment buttons. Every placement starts with a written application and a personal conversation so we can match each puppy's temperament to the rhythm of the right household.",
  },
  {
    title: "Lifetime Return Commitment",
    body: "Our responsibility does not end on go-home day. If a family's circumstances ever change at any point during a dog's life, we stand ready to welcome the dog back into our care or assist personally with a safe transition.",
  },
];

export default function BreedingPhilosophyPage() {
  return (
    <div className="mx-auto max-w-[90rem] px-5 py-14 sm:px-8 sm:py-22 lg:px-12">
      <div className="grid gap-8 border-b border-ink/18 pb-12 lg:grid-cols-12 lg:items-end lg:pb-16">
        <div className="lg:col-span-7">
          <p className="kicker text-ink/72">Stewardship &amp; Care</p>
          <LineMaskHeading as="h1" className="type-display mt-3 font-normal text-ink">
            Our Breeding <span className="italic font-light">Philosophy</span>
          </LineMaskHeading>
        </div>
        <div className="lg:col-span-5">
          <p className="type-lead prose-editorial text-ink/82">
            Breeding a companion dog is a fifteen-year promise to both the dog and the family who
            welcomes them. Every decision in our home program begins with long-term wellness and
            emotional steadiness.
          </p>
        </div>
      </div>

      {/* Full-width cinematic photographic moment */}
      <div className="mt-12 sm:mt-16">
        <ScrollParallaxFrame offsetPx={16} className="rounded-[6px] bg-cream-subtle">
          <EditorialImageReveal priority className="bg-cream-subtle">
            <EditorialPhoto
              editorialSrc="/images/editorial/philosophy-home.jpg"
              altText="Cream long-coat American Chihuahua resting on a woven wool rug in a sunlit oak living room"
              aspectRatio="16:9"
              width={1600}
              className="max-h-[64vh]"
              priority
              sizes="(max-width: 1024px) 100vw, 90vw"
            />
          </EditorialImageReveal>
        </ScrollParallaxFrame>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink/72">
          <span>Raised in everyday daylight and unhurried family routines.</span>
          <span className="kicker">Editorial Brand Atmosphere</span>
        </div>
      </div>

      <EditorialReveal className="mt-16 sm:mt-20">
        <EditorialRule className="h-px w-full bg-ink/20" />
        <StaggerGroup className="divide-y divide-ink/15 border-b border-ink/18">
          {PILLARS.map((item) => (
            <StaggerItem
              key={item.title}
              className="grid gap-4 py-8 sm:py-10 lg:grid-cols-12 lg:items-baseline"
            >
              <div className="flex items-center gap-3 lg:col-span-5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-burnt-orange"
                />
                <h2 className="font-serif text-2xl font-normal text-ink sm:text-3xl">
                  {item.title}
                </h2>
              </div>
              <p className="prose-editorial text-base leading-relaxed text-ink/82 lg:col-span-7">
                {item.body}
              </p>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </EditorialReveal>

      <EditorialReveal className="mt-16 grid gap-10 border-t border-ink/15 pt-14 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <EditorialImageReveal className="overflow-hidden rounded-[6px] bg-cream-subtle">
            <EditorialPhoto
              editorialSrc="/images/editorial/family-bond.jpg"
              altText="Small smooth-coat Chihuahua curled contentedly in a person's lap on an oatmeal linen sofa"
              aspectRatio="16:10"
              width={900}
              sizes="(max-width: 1024px) 100vw, 40vw"
            />
          </EditorialImageReveal>
        </div>
        <div className="space-y-6 lg:col-span-7 lg:pl-6">
          <div>
            <p className="kicker text-ink/72">Next Chapter</p>
            <p className="type-headline mt-2 font-light text-ink">
              See the veterinary standards <span className="italic">behind every pairing</span>.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Button asChild size="lg">
              <Link href="/health-standards">
                Health &amp; Veterinary Standards
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/parents">Meet the Parents</Link>
            </Button>
          </div>
        </div>
      </EditorialReveal>
    </div>
  );
}
