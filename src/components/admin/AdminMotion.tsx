"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { APPLE_EASE, SILK_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Silky GPU entrance wrapper for Admin Studio pages.
 */
export function AdminPageReveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: SILK_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered container & item primitives for Admin KPI grids and studio cards.
 */
export function AdminStaggerGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.045, delayChildren: 0.04 } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AdminStaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.42, ease: APPLE_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Crisp percentage progress bar with smooth GPU fill, stage label, and tabular percentage counter.
 */
export function PercentageProgressBar({
  percent,
  label,
  sublabel,
  className,
}: {
  percent: number;
  label: string;
  sublabel?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("space-y-2", className)}
    >
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-ink">{label}</p>
          {sublabel ? <p className="truncate text-[11px] text-ink/65">{sublabel}</p> : null}
        </div>
        <span className="shrink-0 font-sans text-sm font-bold text-burnt-orange-text tabular-ledger">
          {clamped}%
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-cream-subtle">
        <motion.div
          initial={{ width: "0%" }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.28, ease: APPLE_EASE }}
          className="h-full rounded-full bg-burnt-orange"
        />
      </div>
    </div>
  );
}
