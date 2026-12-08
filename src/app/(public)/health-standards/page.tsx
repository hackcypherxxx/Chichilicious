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
import { getPublicParents } from "@/features/parents/service";
import { Button } from "@/components/ui/Button";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { formatDisplayDate } from "@/lib/utils";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Health & Veterinary Standards",
  description:
    "Specific parent health testing protocols (cardiac, patella, eye, DNA panel), puppy veterinary care milestones, and our plain-language health guarantee.",
  path: "/health-standards",
});

export default async function HealthStandardsPage() {
  const parents = await getPublicParents();
  const parentsWithClearances = parents.filter((p) => p.clearances.length > 0);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Health & Veterinary Standards", path: "/health-standards" },
  ]);

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {/* Ink Black High-Contrast Editorial Masthead */}
      <section className="bg-ink py-18 text-cream sm:py-26">
        <div className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="kicker text-cream/75">Verifiable Transparency</p>
              <LineMaskHeading as="h1" className="type-display mt-3 font-light text-cream">
                Health &amp; Veterinary <span className="italic">Standards</span>
              </LineMaskHeading>
            </div>
            <div className="lg:col-span-5">
              <p className="type-lead prose-editorial text-cream/85">
                We treat health testing as the cornerstone of breeder accountability. Individual
                parent clearance records appear strictly as documented and verified by our
                veterinarian.
              </p>
            </div>
          </div>

          <StaggerGroup className="mt-14 grid gap-8 border-t border-cream/20 pt-10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Cardiac Auscultation",
                body: "Veterinary heart screening for murmur-free breeding soundness prior to pairing.",
              },
              {
                title: "Patellar Luxation",
                body: "Orthopedic knee grading supporting lifelong joint stability in toy breeds.",
              },
              {
                title: "Ophthalmic Exam",
                body: "Eye screenings monitoring inherited ocular wellness across generations.",
              },
              {
                title: "DNA Panels",
                body: "Genetic testing informing thoughtful, low-risk parent pairings.",
              },
            ].map((item) => (
              <StaggerItem key={item.title} className="space-y-2.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-8 rounded-full bg-burnt-orange"
                />
                <h2 className="font-serif text-2xl font-normal text-cream">{item.title}</h2>
                <p className="text-sm leading-relaxed text-cream/82">{item.body}</p>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      <EditorialReveal className="mx-auto max-w-[90rem] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-start">
          <section className="lg:col-span-7">
            <p className="kicker text-ink/72">Registry Ledger</p>
            <h2 className="type-headline mt-2 font-normal text-ink">
              Documented Parent Clearances
            </h2>
            {parentsWithClearances.length === 0 ? (
              <p className="mt-6 border-t border-ink/18 pt-6 text-base leading-relaxed text-ink/82">
                Verified parent test certificates will appear in this ledger as the breeder enters
                each parent&apos;s official examination dates and registry numbers in the Admin
                Studio. We never pre-fill or fabricate clearances.
              </p>
            ) : (
              <div className="mt-8 divide-y divide-ink/18 border-y border-ink/18">
                {parentsWithClearances.map((parent) => (
                  <div key={parent.id} className="py-6">
                    <h3 className="font-serif text-2xl font-normal text-ink">
                      <Link
                        href={`/parents/${parent.slug}`}
                        className="transition-colors hover:text-burnt-orange-text"
                      >
                        {parent.name}
                      </Link>{" "}
                      <span className="font-sans text-sm text-ink/72">
                        ({parent.sex === "male" ? "Sire" : "Dam"})
                      </span>
                    </h3>
                    <ul className="mt-3 divide-y divide-ink/12 text-sm">
                      {parent.clearances.map((c) => (
                        <li key={c.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                          <span className="font-medium capitalize text-ink">
                            {c.testType.replace("_", " ")} · {c.registry}: {c.result}
                            {c.certificateNumber ? ` (#${c.certificateNumber})` : ""}
                          </span>
                          <span className="text-ink/72 tabular-ledger">
                            {formatDisplayDate(c.testedDate)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>

          <aside className="space-y-6 border-t border-ink/18 pt-8 lg:sticky lg:top-28 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <EditorialImageReveal className="overflow-hidden rounded-[6px] border border-ink/14 bg-cream-subtle">
              <EditorialPhoto
                editorialSrc="/images/editorial/vet-stewardship.jpg"
                altText="Gentle veterinary heart auscultation check on a calm fawn smooth-coat Chihuahua seated on a folded cream cotton towel"
                aspectRatio="4:3"
                width={900}
                sizes="(max-width: 1024px) 100vw, 38vw"
              />
            </EditorialImageReveal>
            <div>
              <p className="kicker text-ink/72">Go-Home Protocol</p>
              <h2 className="mt-2 font-serif text-3xl font-normal text-ink">
                Before Your Puppy Goes Home
              </h2>
            </div>
            <ul className="mt-6 divide-y divide-ink/12 text-sm text-ink/85">
              {[
                "Licensed veterinary head-to-tail wellness exam with written documentation",
                "Age-appropriate core vaccinations and preventative deworming log",
                "Microchip identification recorded prior to departure",
                "Written plain-language Health Guarantee shared prior to any deposit",
              ].map((line) => (
                <li key={line} className="flex items-start gap-3 py-3.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-burnt-orange"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/legal/health-guarantee">
                  Health Guarantee
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/puppy-development">Milestones</Link>
              </Button>
            </div>
          </aside>
        </div>
      </EditorialReveal>
    </div>
  );
}
