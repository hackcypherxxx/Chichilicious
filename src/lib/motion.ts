import type { Transition, Variants } from "motion/react";

/**
 * Coordinated Motion Design System — Apple Precision × Warm Editorial Pet Brand
 *
 * Architecture & Ownership:
 * - Single motion engine (`motion/react`) owns scroll-driven storytelling, stateful UI,
 *   layout transitions (`layoutId`), masked typography, and gallery choreography.
 * - Pure CSS owns high-frequency hover/focus micro-interactions and zero-hydration hero LCP reveals.
 * - Zero competing animation libraries on any DOM node.
 * - Strictly honors `prefers-reduced-motion` via `<MotionConfig reducedMotion="user">` and `useReducedMotion()`.
 */

export const APPLE_EASE = [0.22, 1, 0.36, 1] as const;
export const SILK_EASE = [0.16, 1, 0.3, 1] as const;
export const TACTILE_EASE = [0.25, 1, 0.5, 1] as const;

// Legacy alias kept for full compatibility across existing imports
export const EDITORIAL_EASE = APPLE_EASE;

export const DURATIONS = {
  instant: 0.16,
  fast: 0.24,
  base: 0.48,
  editorial: 0.72,
  cinematic: 0.92,
} as const;

export const SCROLL_SPRING = {
  stiffness: 150,
  damping: 28,
  mass: 0.32,
} as const;

export const transitions = {
  hero: {
    duration: DURATIONS.editorial,
    ease: SILK_EASE,
  } satisfies Transition,
  section: {
    duration: 0.52,
    ease: APPLE_EASE,
  } satisfies Transition,
  interactive: {
    duration: DURATIONS.instant,
    ease: TACTILE_EASE,
  } satisfies Transition,
  panel: {
    duration: DURATIONS.fast,
    ease: APPLE_EASE,
  } satisfies Transition,
  page: {
    duration: 0.32,
    ease: APPLE_EASE,
  } satisfies Transition,
  galleryCrossfade: {
    duration: 0.38,
    ease: SILK_EASE,
  } satisfies Transition,
} as const;

export const heroLineVariants: Variants = {
  hidden: { opacity: 0, y: "105%" },
  visible: (index: number = 0) => ({
    opacity: 1,
    y: "0%",
    transition: {
      duration: 0.78,
      delay: index * 0.09,
      ease: SILK_EASE,
    },
  }),
};

export const heroLineReducedVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.2 },
  },
};

export const sectionRevealVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: transitions.section,
  },
};

export const sectionRevealReducedVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.18 },
  },
};

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.02,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.48,
      ease: APPLE_EASE,
    },
  },
};

export const staggerItemReducedVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.18 },
  },
};

export const dropdownVariants: Variants = {
  closed: {
    opacity: 0,
    y: -6,
    scale: 0.985,
    transition: { duration: 0.16, ease: TACTILE_EASE },
  },
  open: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: APPLE_EASE },
  },
};

export const panelFadeVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: transitions.panel },
  exit: { opacity: 0, y: -4, transition: { duration: 0.14 } },
};

export const mobileMenuVariants: Variants = {
  closed: { opacity: 0, y: -10, transition: { duration: 0.18, ease: APPLE_EASE } },
  open: { opacity: 1, y: 0, transition: { duration: 0.28, ease: SILK_EASE } },
};

export const gallerySlideVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? 22 : -22,
    scale: 1.015,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      duration: 0.42,
      ease: SILK_EASE,
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? -18 : 18,
    scale: 0.99,
    transition: {
      duration: 0.26,
      ease: TACTILE_EASE,
    },
  }),
};

export const viewportOnce = {
  once: true,
  amount: 0.08,
  margin: "0px 0px -36px 0px",
} as const;
