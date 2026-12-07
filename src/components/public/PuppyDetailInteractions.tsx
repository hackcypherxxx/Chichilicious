"use client";

import * as React from "react";
import { Check, ChevronDown, Share2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { APPLE_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function SharePuppyButton({ puppyName }: { puppyName: string }) {
  const [copied, setCopied] = React.useState(false);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${puppyName} — Chichilicious Puppies`,
          text: `Meet ${puppyName}, an American Chihuahua companion at Chichilicious Puppies.`,
          url,
        });
        return;
      } catch {
        // User cancelled or share unavailable — fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={`Share ${puppyName}'s profile link`}
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.97]",
        copied
          ? "border-burnt-orange/40 bg-burnt-orange/10 text-burnt-orange-text"
          : "border-ink/15 bg-cream-elevated text-ink/82 hover:border-ink/35 hover:text-ink"
      )}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Link Copied</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}

const DOSSIER_CHAPTERS = [
  { id: "specifications", label: "Specifications & Growth" },
  { id: "lineage", label: "Lineage" },
  { id: "veterinary", label: "Veterinary & Health" },
  { id: "go-home", label: "Included & Travel" },
  { id: "placement-journey", label: "Placement Journey" },
];

export function DossierChapterNav() {
  const [activeId, setActiveId] = React.useState<string>("specifications");

  React.useEffect(() => {
    const elements = DOSSIER_CHAPTERS.map((c) => document.getElementById(c.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-22% 0px -60% 0px", threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <nav
      aria-label="Puppy dossier sections"
      className="sticky top-[74px] z-30 -mx-5 border-y border-ink/12 bg-cream/88 px-5 py-2.5 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12"
    >
      <div className="mx-auto flex max-w-[90rem] items-center gap-1.5 overflow-x-auto no-scrollbar">
        {DOSSIER_CHAPTERS.map((chapter) => {
          const isActive = activeId === chapter.id;
          return (
            <a
              key={chapter.id}
              href={`#${chapter.id}`}
              onClick={() => setActiveId(chapter.id)}
              className={cn(
                "shrink-0 rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition-all duration-200",
                isActive
                  ? "bg-ink text-cream shadow-xs"
                  : "text-ink/70 hover:bg-ink/8 hover:text-ink"
              )}
            >
              {chapter.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}

export function CompanionFaqList({ items }: { items: { question: string; answer: string }[] }) {
  const [openIdx, setOpenIdx] = React.useState<number | null>(0);

  return (
    <div className="divide-y divide-ink/14 border-y border-ink/14">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.question} className="py-4">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 text-left"
            >
              <span className="font-serif text-lg font-normal text-ink sm:text-xl">
                {item.question}
              </span>
              <span
                className={cn(
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/14 text-ink transition-transform duration-300",
                  isOpen && "rotate-180 bg-ink text-cream"
                )}
              >
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: APPLE_EASE }}
                  className="overflow-hidden"
                >
                  <p className="pt-3 pr-8 text-sm leading-relaxed text-ink/78">{item.answer}</p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
