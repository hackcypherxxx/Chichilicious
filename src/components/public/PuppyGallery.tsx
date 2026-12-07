"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import type { PuppyPhotoView } from "@/features/puppies/service";
import { APPLE_EASE, gallerySlideVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function PuppyGallery({
  puppyName,
  photos,
  isSample = false,
}: {
  puppyName: string;
  photos: PuppyPhotoView[];
  isSample?: boolean;
}) {
  const [[activeIndex, direction], setSlide] = React.useState<[number, number]>([0, 0]);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const prefersReduced = useReducedMotion();
  const touchStartX = React.useRef<number | null>(null);

  const count = photos.length;
  const current = photos[activeIndex];

  const selectIndex = React.useCallback((nextIdx: number) => {
    setSlide(([prevIdx]) => [nextIdx, nextIdx >= prevIdx ? 1 : -1]);
  }, []);

  const goPrev = React.useCallback(() => {
    if (count <= 1) return;
    setSlide(([prev]) => [(prev - 1 + count) % count, -1]);
  }, [count]);

  const goNext = React.useCallback(() => {
    if (count <= 1) return;
    setSlide(([prev]) => [(prev + 1) % count, 1]);
  }, [count]);

  React.useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, goPrev, goNext]);

  if (count === 0) {
    return (
      <div className="overflow-hidden rounded-xl border border-ink/14 bg-cream-elevated">
        <EditorialPhoto
          publicId={null}
          altText={`Photo placeholder for ${puppyName}`}
          aspectRatio="4:5"
          isSample={isSample}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        className="relative overflow-hidden rounded-xl border border-ink/14 bg-cream-elevated"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
          if (Math.abs(delta) > 45) {
            if (delta > 0) goPrev();
            else goNext();
          }
          touchStartX.current = null;
        }}
      >
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={current?.id}
            custom={direction}
            variants={
              prefersReduced
                ? {
                    enter: { opacity: 0 },
                    center: { opacity: 1, transition: { duration: 0.12 } },
                    exit: { opacity: 0, transition: { duration: 0.1 } },
                  }
                : gallerySlideVariants
            }
            initial="enter"
            animate="center"
            exit="exit"
            className="will-change-transform"
          >
            <EditorialPhoto
              publicId={current?.publicId}
              altText={current?.altText || `${puppyName} portrait`}
              aspectRatio="4:5"
              width={800}
              focalX={current?.focalX}
              focalY={current?.focalY}
              priority
              isSample={isSample}
            />
          </motion.div>
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={`Open full-size photograph of ${puppyName}`}
          className="glass-cream absolute right-3 bottom-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-ink/14 px-3.5 py-2 text-sm font-medium text-ink transition-transform duration-200 hover:scale-[1.02] hover:bg-cream active:scale-[0.98]"
        >
          <Expand className="h-4 w-4" aria-hidden="true" />
          <span>View Larger</span>
        </button>

        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photograph"
              className="glass-cream absolute top-1/2 left-3 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-ink/14 text-ink transition-transform duration-200 hover:scale-105 hover:bg-cream active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photograph"
              className="glass-cream absolute top-1/2 right-3 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-ink/14 text-ink transition-transform duration-200 hover:scale-105 hover:bg-cream active:scale-95"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>

      {current?.caption ? <p className="text-sm text-ink/78">{current.caption}</p> : null}

      {count > 1 ? (
        <div
          role="tablist"
          aria-label={`${puppyName} photo thumbnails`}
          className="grid grid-cols-4 gap-3 sm:grid-cols-5"
        >
          {photos.map((photo, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={photo.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Show photo ${idx + 1} of ${count}`}
                onClick={() => selectIndex(idx)}
                className={cn(
                  "relative overflow-hidden rounded-lg border transition-opacity duration-200",
                  isSelected
                    ? "border-transparent opacity-100"
                    : "border-ink/14 opacity-75 hover:opacity-100"
                )}
              >
                <EditorialPhoto
                  publicId={photo.publicId}
                  altText={photo.altText}
                  aspectRatio="4:5"
                  width={320}
                  focalX={photo.focalX}
                  focalY={photo.focalY}
                />
                {isSelected ? (
                  <motion.span
                    layoutId={prefersReduced ? undefined : "gallery-thumb-active"}
                    transition={{ duration: 0.28, ease: APPLE_EASE }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-burnt-orange ring-inset"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      <Dialog.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="glass-ink fixed inset-0 z-50" />
          <Dialog.Content className="fixed inset-4 z-50 m-auto flex max-h-[92vh] max-w-4xl flex-col overflow-hidden rounded-xl border border-ink/18 bg-cream p-4 shadow-2xl sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-4">
              <Dialog.Title className="font-serif text-lg font-medium text-ink">
                {puppyName} — Photo {activeIndex + 1} of {count}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close photograph lightbox"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-ink/14 bg-cream-elevated text-ink transition-colors hover:bg-cream-subtle/70"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
            <div className="relative flex-1 overflow-auto">
              <EditorialPhoto
                publicId={current?.publicId}
                altText={current?.altText || `${puppyName} enlarged portrait`}
                aspectRatio="4:5"
                width={1200}
                focalX={current?.focalX}
                focalY={current?.focalY}
                className="mx-auto max-w-xl rounded-lg"
              />
            </div>
            {count > 1 ? (
              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={goPrev}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-ink/14 bg-cream-elevated px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-subtle/60"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-ink/14 bg-cream-elevated px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-subtle/60"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
