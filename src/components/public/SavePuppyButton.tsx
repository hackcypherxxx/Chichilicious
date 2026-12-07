"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Bookmark } from "lucide-react";
import { useSavedPuppies } from "@/lib/saved-puppies";
import { TACTILE_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function SavePuppyButton({
  slug,
  puppyName,
  className,
}: {
  slug: string;
  puppyName: string;
  className?: string;
}) {
  const { isSaved, toggle } = useSavedPuppies();
  const prefersReduced = useReducedMotion();
  const saved = isSaved(slug);

  return (
    <motion.button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(slug);
      }}
      whileTap={prefersReduced ? undefined : { scale: 0.9 }}
      transition={{ duration: 0.16, ease: TACTILE_EASE }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${puppyName} from shortlist` : `Save ${puppyName} to shortlist`}
      title={saved ? "Saved to your shortlist" : "Save to shortlist"}
      className={cn(
        "glass-cream inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burnt-orange",
        saved
          ? "border-burnt-orange text-burnt-orange-text"
          : "border-ink/15 text-ink hover:border-ink/40 hover:text-burnt-orange-text",
        className
      )}
    >
      <Bookmark
        aria-hidden="true"
        className={cn(
          "h-4 w-4 transition-transform duration-200",
          saved ? "fill-burnt-orange text-burnt-orange scale-105" : ""
        )}
      />
    </motion.button>
  );
}
