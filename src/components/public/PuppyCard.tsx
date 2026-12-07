import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SavePuppyButton } from "@/components/public/SavePuppyButton";
import type { PuppyCardDTO } from "@/features/puppies/service";
import { computeAgeFromDob, formatCurrencyCents } from "@/lib/utils";

/**
 * Editorial Catalogue Plate — Puppy Card.
 * - Photo-dominant 4:5 portrait plate with smooth GPU hover elevation & subtle scale settle.
 * - Tactile shortlist bookmark control (client island; card stays a pure Server Component).
 * - Progressive hover reveal strip surfacing coat/readiness summary cleanly without clutter.
 */
export function PuppyCard({ puppy }: { puppy: PuppyCardDTO; index?: number }) {
  const ageLabel =
    puppy.ageWeeks != null && puppy.ageWeeks > 0
      ? `${puppy.ageWeeks} ${puppy.ageWeeks === 1 ? "week" : "weeks"} old`
      : computeAgeFromDob(puppy.dob);
  const sexLabel = puppy.sex === "male" ? "Male" : "Female";
  const coatLabel = puppy.coatType === "long" ? "Long Coat" : "Smooth Coat";

  return (
    <article className="puppy-card-hover group flex h-full flex-col overflow-hidden rounded-[20px] border border-ink/12 bg-white shadow-[0_10px_30px_-22px_rgba(17,17,17,0.22)]">
      <div className="relative overflow-hidden">
        <Link
          href={`/puppies/${puppy.slug}`}
          className="relative block overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-burnt-orange"
          aria-label={`View profile for ${puppy.name}`}
        >
          <EditorialPhoto
            publicId={puppy.primaryPhoto?.publicId}
            altText={
              puppy.primaryPhoto?.altText ||
              `${puppy.name}, ${coatLabel.toLowerCase()} ${puppy.coatColor} Chihuahua puppy`
            }
            aspectRatio="4:5"
            width={640}
            focalX={puppy.primaryPhoto?.focalX ?? 0.5}
            focalY={puppy.primaryPhoto?.focalY ?? 0.4}
            isSample={puppy.isSample}
            imgClassName="puppy-card-photo"
          />

          {/* Subtle progressive hover readout */}
          <div
            aria-hidden="true"
            className="puppy-card-reveal glass-cream pointer-events-none absolute inset-x-3.5 bottom-3.5 hidden items-center justify-between rounded-full border border-ink/12 px-4 py-2 text-[11px] font-medium tracking-wide text-ink sm:flex"
          >
            <span>
              {coatLabel} · {puppy.coatColor}
            </span>
            <span className="font-semibold text-burnt-orange-text">Open profile &rarr;</span>
          </div>
        </Link>

        <div className="pointer-events-none absolute top-3.5 left-3.5">
          <StatusBadge status={puppy.status} className="glass-cream border-ink/15" />
        </div>

        <div className="absolute top-3 right-3 z-10">
          <SavePuppyButton slug={puppy.slug} puppyName={puppy.name} />
        </div>
      </div>

      <div className="flex flex-1 flex-col px-5 pt-5 pb-6 sm:px-6 sm:pt-6 sm:pb-7">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-[1.75rem] leading-tight font-normal text-ink sm:text-[1.9rem]">
            <Link
              href={`/puppies/${puppy.slug}`}
              className="transition-colors hover:text-burnt-orange-text"
            >
              {puppy.name}
            </Link>
          </h3>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3.5 border-t border-ink/14 pt-4 text-sm">
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink/72">Sex</dt>
            <dd className="mt-0.5 font-medium text-ink">{sexLabel}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink/72">Age</dt>
            <dd className="mt-0.5 font-medium text-ink">{ageLabel}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink/72">
              Color
            </dt>
            <dd className="mt-0.5 font-medium text-ink">{puppy.coatColor}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink/72">
              Coat
            </dt>
            <dd className="mt-0.5 font-medium text-ink">{coatLabel}</dd>
          </div>
          {puppy.feeEnabled && puppy.placementFeeCents !== null ? (
            <div className="col-span-2 flex items-baseline justify-between border-t border-ink/14 pt-3">
              <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink/72">
                Placement Fee
              </dt>
              <dd className="font-serif text-xl font-medium text-ink tabular-ledger">
                {formatCurrencyCents(puppy.placementFeeCents)}
              </dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-auto pt-6">
          <Link
            href={`/puppies/${puppy.slug}`}
            className="flex min-h-11 w-full items-center justify-between border-t border-ink/18 pt-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-burnt-orange-text transition-colors hover:text-ink"
          >
            <span>View Puppy Profile</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-220 group-hover:translate-x-1 motion-reduce:transform-none"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
