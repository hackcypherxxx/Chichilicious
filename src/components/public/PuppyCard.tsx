import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { SavePuppyButton } from "@/components/public/SavePuppyButton";
import type { PuppyCardDTO } from "@/features/puppies/service";
import { formatCurrencyCents, cn } from "@/lib/utils";

const STATUS_META: Record<
  PuppyCardDTO["status"],
  { label: string; dotClass: string; textClass: string }
> = {
  available: {
    label: "Available",
    dotClass: "bg-success",
    textClass: "text-ink",
  },
  reserved: {
    label: "Reserved",
    dotClass: "bg-burnt-orange",
    textClass: "text-burnt-orange-text",
  },
  upcoming: {
    label: "Upcoming",
    dotClass: "bg-ink/60",
    textClass: "text-ink/80",
  },
  placed: {
    label: "Placed",
    dotClass: "bg-ink/35",
    textClass: "text-ink/65",
  },
  archived: {
    label: "Archived",
    dotClass: "bg-ink/30",
    textClass: "text-ink/55",
  },
};

/**
 * Unboxed Fine-Art Editorial Gallery Plate — Puppy Card.
 * - Sits directly on the warm cream canvas with zero SaaS card-box clutter.
 * - Crisp 4:5 portrait frame with silk zoom, hairline bottom ink/burnt-orange rule,
 *   archival matte corner status placard, and restrained magazine typography below.
 */
export function PuppyCard({
  puppy,
  priority = false,
}: {
  puppy: PuppyCardDTO;
  priority?: boolean;
}) {
  const ageLabel =
    puppy.ageWeeks != null && puppy.ageWeeks > 0
      ? `${puppy.ageWeeks} ${puppy.ageWeeks === 1 ? "wk" : "wks"}`
      : null;
  const sexLabel = puppy.sex === "male" ? "Male" : "Female";
  const coatLabel = puppy.coatType === "long" ? "Long Coat" : "Smooth Coat";
  const statusInfo = STATUS_META[puppy.status] ?? STATUS_META.available;
  const noteLine =
    puppy.markings?.trim() || puppy.litterName?.trim() || "Home-raised · Vet cleared";

  return (
    <article className="puppy-card-hover group flex h-full flex-col">
      {/* Fine-Art Framed Portrait Stage */}
      <div className="relative overflow-hidden rounded-[3px] bg-cream-elevated ring-1 ring-ink/10">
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
            priority={priority}
            isSample={puppy.isSample}
            imgClassName="puppy-card-photo"
          />

          {/* Subtle warm bottom scrim only on fine-pointer hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/38 via-ink/10 to-transparent opacity-0 transition-opacity duration-400 group-hover:opacity-100"
          />

          {/* Whisper-quiet hover dossier cue in bottom-right */}
          <span
            aria-hidden="true"
            className="puppy-card-reveal pointer-events-none absolute right-3.5 bottom-3.5 hidden items-center gap-1 rounded-[2px] bg-cream/94 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink backdrop-blur-xs sm:inline-flex"
          >
            Inspect Dossier
            <ArrowUpRight className="h-3 w-3 text-burnt-orange-text" />
          </span>

          {/* Architectural burnt-orange rule drawn across bottom edge on hover */}
          <span
            aria-hidden="true"
            className="puppy-card-rule pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-burnt-orange"
          />
        </Link>

        {/* Matte Archival Status Placard */}
        <div className="pointer-events-none absolute top-3 left-3">
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-[2px] border border-ink/12 bg-cream/92 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] backdrop-blur-xs",
              statusInfo.textClass
            )}
          >
            <span
              aria-hidden="true"
              className={cn("h-1.5 w-1.5 rounded-full", statusInfo.dotClass)}
            />
            {statusInfo.label}
          </span>
        </div>

        {/* Shortlist Bookmark Control */}
        <div className="absolute top-2.5 right-2.5 z-10">
          <SavePuppyButton slug={puppy.slug} puppyName={puppy.name} />
        </div>
      </div>

      {/* Unboxed Magazine Caption & Ledger Typography */}
      <div className="flex flex-1 flex-col pt-4.5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-[1.95rem] leading-[1.06] font-normal tracking-[-0.015em] text-ink sm:text-[2.1rem]">
            <Link
              href={`/puppies/${puppy.slug}`}
              className="transition-colors duration-200 hover:text-burnt-orange-text"
            >
              {puppy.name}
            </Link>
          </h3>

          {puppy.feeEnabled && puppy.placementFeeCents !== null ? (
            <span className="shrink-0 font-serif text-[1.3rem] font-normal text-ink tabular-ledger">
              {formatCurrencyCents(puppy.placementFeeCents)}
            </span>
          ) : (
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55">
              Upon Inquiry
            </span>
          )}
        </div>

        {/* Fluid typographic descriptor — no rigid database grid */}
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] tracking-[0.01em] text-ink/75">
          <span>{sexLabel}</span>
          <span aria-hidden="true" className="text-ink/30">
            &middot;
          </span>
          <span>{coatLabel}</span>
          <span aria-hidden="true" className="text-ink/30">
            &middot;
          </span>
          <span>{puppy.coatColor}</span>
          {ageLabel ? (
            <>
              <span aria-hidden="true" className="text-ink/30">
                &middot;
              </span>
              <span className="text-ink/58">{ageLabel}</span>
            </>
          ) : null}
        </p>

        {/* Quiet Hairline Editorial Footnote + Minimal Dossier Action */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-4 border-t border-ink/12 pt-3">
            <span className="truncate font-serif text-[15px] italic text-ink/65">{noteLine}</span>
            <Link
              href={`/puppies/${puppy.slug}`}
              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:text-burnt-orange-text"
            >
              <span>Dossier</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 text-burnt-orange-text transition-transform duration-240 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
