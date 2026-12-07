"use client";

import * as React from "react";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import {
  SILK_EASE,
  sectionRevealReducedVariants,
  sectionRevealVariants,
  staggerContainerVariants,
  staggerItemReducedVariants,
  staggerItemVariants,
  viewportOnce,
} from "@/lib/motion";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function EditorialReveal({
  children,
  className,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.section
      id={id}
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
      variants={prefersReduced ? sectionRevealReducedVariants : sectionRevealVariants}
      className={className}
    >
      {children}
    </motion.section>
  );
}

/**
 * Pure GPU-composited photographic reveal: combines silky opacity rise
 * with gentle 1.035 -> 1.0 optical scale deceleration inside an overflow-hidden frame.
 * Avoids main-thread clip-path repaints for buttery 60fps scrolling on mobile & desktop.
 */
export function EditorialImageReveal({
  children,
  className,
  priority = false,
}: {
  children: React.ReactNode;
  className?: string;
  priority?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={className ? `overflow-hidden ${className}` : "overflow-hidden"}>
      <motion.div
        initial={{ opacity: 0, scale: 1.035, y: 10 }}
        {...(priority
          ? { animate: { opacity: 1, scale: 1, y: 0 } }
          : {
              whileInView: { opacity: 1, scale: 1, y: 0 },
              viewport: viewportOnce,
            })}
        transition={{ duration: priority ? 0.85 : 0.72, ease: SILK_EASE }}
        className="h-full w-full transform-gpu"
      >
        {children}
      </motion.div>
    </div>
  );
}

export function EditorialRule({ className }: { className?: string }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div aria-hidden="true" className={className} />;
  }
  return (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 0.35 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={viewportOnce}
      transition={{ duration: 0.78, ease: SILK_EASE }}
      style={{ transformOrigin: "left center" }}
      className={className}
    />
  );
}

/**
 * Masked line-by-line hero headline — renders instantly at opacity 1 under reduced motion
 * and glides cleanly out of a hidden baseline mask when motion is permitted.
 */
export function HeroHeadline({
  lines,
  italicSecondLine = true,
}: {
  lines: string[];
  italicSecondLine?: boolean;
}) {
  return (
    <h1 className="type-display font-normal text-ink">
      {lines.map((line, idx) => (
        <span key={line} className="hero-line-mask block">
          <span
            style={{ animationDelay: `${80 + idx * 110}ms` }}
            className={
              idx === 1 && italicSecondLine
                ? "hero-line-reveal block italic font-light text-ink"
                : "hero-line-reveal block"
            }
          >
            {line}
          </span>
        </span>
      ))}
    </h1>
  );
}

/**
 * Masked display heading for page mastheads (`h1`) and scroll-triggered section headings (`h2`/`h3`).
 * - Above-the-fold `h1` uses CSS `.hero-line-reveal` (zero IntersectionObserver race, guaranteed LCP & visibility).
 * - Below-the-fold `h2`/`h3` observes the outer un-transformed wrapper with `amount: "some"` so masked text never stalls.
 */
export function LineMaskHeading({
  children,
  className,
  as = "h2",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  const prefersReduced = useReducedMotion();
  const Tag = as;

  if (prefersReduced) {
    return <Tag className={className}>{children}</Tag>;
  }

  if (as === "h1") {
    return (
      <h1 className={className}>
        <span className="hero-line-mask block">
          <span className="hero-line-reveal block" style={{ animationDelay: "60ms" }}>
            {children}
          </span>
        </span>
      </h1>
    );
  }

  return (
    <Tag className={className}>
      <motion.span
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: "some" }}
        className="block overflow-hidden pb-[0.06em]"
      >
        <motion.span
          variants={{
            hidden: { y: "100%", opacity: 0.01 },
            visible: {
              y: "0%",
              opacity: 1,
              transition: { duration: 0.72, ease: SILK_EASE },
            },
          }}
          className="block will-change-transform"
        >
          {children}
        </motion.span>
      </motion.span>
    </Tag>
  );
}

/**
 * Staggered choreography wrappers for multi-item editorial lists & grids.
 */
export function StaggerGroup({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
      variants={staggerContainerVariants}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      variants={prefersReduced ? staggerItemReducedVariants : staggerItemVariants}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Subtle zero-blocking route entrance transition for public template.tsx.
 * Driven by CSS @media (prefers-reduced-motion: no-preference) so SSR paints
 * immediately at opacity: 1 under reduced-motion with zero hydration delay.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return <div className="page-enter-reveal">{children}</div>;
}
