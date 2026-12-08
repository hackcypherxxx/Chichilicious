import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EditorialReveal, LineMaskHeading } from "@/components/motion/EditorialMotion";
import { DevelopmentScrollStory, type DevelopmentChapter } from "@/components/motion/ScrollStory";
import { Button } from "@/components/ui/Button";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Puppy Development & Socialization",
  description:
    "Week-by-week home development and socialization timeline from neonatal care through veterinary clearance and go-home readiness.",
  path: "/puppy-development",
});

const MILESTONES: DevelopmentChapter[] = [
  {
    weeks: "Weeks 1 – 2",
    title: "Warmth, Weight Tracking & Calm Nursery Care",
    body: "Newborn Chihuahuas require stable warmth, peaceful maternal bonding, and attentive twice-daily weight checks. We keep the nursery tranquil and closely monitor steady nursing and thriving growth.",
    caption: "Stable nursery warmth, peaceful maternal bonding, and twice-daily gram checks.",
    focalY: 0.5,
    editorialSrc: "/images/editorial/nursery-basket.jpg",
    altText:
      "Two young Chihuahua littermates sleeping peacefully together inside a woven linen-lined basket",
  },
  {
    weeks: "Weeks 3 – 4",
    title: "Opening Eyes & Gentle Sensory Introduction",
    body: "As eyes and ears open, puppies begin exploring soft bedding textures, calm human voices, and brief gentle handling sessions that build quiet trust without overstimulation.",
    caption: "First sight, soft natural linen textures, and quiet human conversation.",
    focalY: 0.45,
    editorialSrc: "/images/editorial/development-care.jpg",
    altText:
      "Gentle hands in a cream knit sweater cradling a calm cream Chihuahua puppy by a sunlit window",
  },
  {
    weeks: "Weeks 5 – 7",
    title: "Home Sounds, Play & Early Foundations",
    body: "Puppies transition to small-breed starter meals alongside mother, experience normal everyday household acoustics, and begin early potty-area habits and gentle grooming touch.",
    caption: "Household acoustics, starter nutrition, and gentle early grooming introductions.",
    focalY: 0.46,
    editorialSrc: "/images/editorial/hero-cuddle.jpg",
    altText:
      "Small fawn-and-white smooth-coat Chihuahua resting calmly on a folded oatmeal cashmere throw",
  },
  {
    weeks: "Weeks 8 – 10",
    title: "Confidence Building & First Veterinary Wellness Visit",
    body: "Individual personalities blossom. Puppies practice short, positive crate rest periods, receive their first licensed veterinary examination and age-appropriate immunizations, and enjoy supervised exploration.",
    caption: "Positive crate comfort, first licensed veterinary exam, and supervised exploration.",
    focalY: 0.45,
    editorialSrc: "/images/editorial/vet-stewardship.jpg",
    altText:
      "Gentle veterinary stethoscope check on a calm fawn Chihuahua seated on a cream cotton towel",
  },
  {
    weeks: "Weeks 10 – 12+",
    title: "Final Clearance & Thoughtful Transition Home",
    body: "We release puppies only when both weight stability and emotional readiness are confirmed—typically between 10 and 12 weeks, or slightly longer for smaller individuals.",
    caption: "Final weight stability, veterinary clearance, and unhurried transition home.",
    focalY: 0.48,
    editorialSrc: "/images/editorial/go-home-day.jpg",
    altText:
      "Poised cream Chihuahua peeking calmly from a structured cream travel carrier beside a ribbon-tied placement folder",
  },
];

export default function PuppyDevelopmentPage() {
  return (
    <div>
      <div className="mx-auto max-w-[90rem] px-5 pt-14 sm:px-8 sm:pt-22 lg:px-12">
        <div className="grid gap-8 border-b border-ink/18 pb-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="kicker text-ink/72">Early Foundations</p>
            <LineMaskHeading as="h1" className="type-display mt-3 font-normal text-ink">
              Puppy Development &amp; <span className="italic font-light">Socialization</span>
            </LineMaskHeading>
          </div>
          <div className="lg:col-span-5">
            <p className="type-lead prose-editorial text-ink/82">
              Early life experiences shape how a Chihuahua meets the world for years to come. Scroll
              through each chapter of our twelve-week home preparation.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Scroll-Progress Storytelling Timeline */}
      <DevelopmentScrollStory chapters={MILESTONES} />

      <EditorialReveal className="border-t border-ink/15 bg-cream-subtle/50 py-16 sm:py-20">
        <div className="mx-auto flex max-w-[90rem] flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
          <div>
            <p className="kicker text-ink/72">Ready for the Next Step</p>
            <h2 className="type-headline mt-2 font-light text-ink">
              Explore our <span className="italic">transparent placement process</span>.
            </h2>
          </div>
          <div className="flex flex-wrap gap-4">
            <Button asChild size="lg">
              <Link href="/placement-process">
                View Placement Process
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/puppies">Meet Our Puppies</Link>
            </Button>
          </div>
        </div>
      </EditorialReveal>
    </div>
  );
}
