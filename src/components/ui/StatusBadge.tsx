import { cn } from "@/lib/utils";

export type PuppyStatus = "upcoming" | "available" | "reserved" | "placed" | "archived";

const STATUS_META: Record<PuppyStatus, { label: string; dotClass: string; surfaceClass: string }> =
  {
    available: {
      label: "Available",
      dotClass: "bg-success",
      surfaceClass: "bg-cream border-ink/20 text-ink",
    },
    reserved: {
      label: "Reserved",
      dotClass: "bg-burnt-orange",
      surfaceClass: "bg-cream-subtle border-ink/20 text-ink",
    },
    placed: {
      label: "Placed",
      dotClass: "bg-ink",
      surfaceClass: "bg-cream-subtle/70 border-ink/15 text-ink",
    },
    upcoming: {
      label: "Upcoming",
      dotClass: "bg-ink/45",
      surfaceClass: "bg-cream border-ink/20 text-ink",
    },
    archived: {
      label: "Archived",
      dotClass: "bg-ink/30",
      surfaceClass: "bg-cream-subtle/50 border-ink/15 text-ink/75",
    },
  };

/**
 * Accessible status indicator: ALWAYS pairs a colored dot with explicit high-contrast text.
 * Never conveys status by color alone.
 */
export function StatusBadge({ status, className }: { status: PuppyStatus; className?: string }) {
  const meta = STATUS_META[status] ?? STATUS_META.upcoming;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium tracking-wide",
        meta.surfaceClass,
        className
      )}
    >
      <span aria-hidden="true" className={cn("h-2 w-2 shrink-0 rounded-full", meta.dotClass)} />
      <span>{meta.label}</span>
    </span>
  );
}
