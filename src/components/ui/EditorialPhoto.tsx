import Image from "next/image";
import { BrandMark } from "@/components/ui/BrandLogo";
import { buildCloudinaryImageUrl } from "@/lib/cloudinary/url";
import { cn } from "@/lib/utils";

/**
 * Renders:
 * 1) Real Cloudinary-hosted photography (f_auto, q_auto, fl_strip_profile, focal crop), OR
 * 2) Explicitly non-inventory Editorial Brand Atmosphere photography (`editorialSrc`, strictly for hero/philosophy/home spreads), OR
 * 3) An unmistakable architectural Cream placeholder plate ("Photo coming soon" / "Sample image, not an available puppy") for un-uploaded real inventory.
 */
export function EditorialPhoto({
  publicId,
  editorialSrc,
  altText,
  width = 640,
  aspectRatio = "4:5",
  focalX = 0.5,
  focalY = 0.4,
  priority = false,
  isSample = false,
  placeholderLabel,
  className,
  imgClassName,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
}: {
  publicId?: string | null;
  editorialSrc?: string | null;
  altText: string;
  width?: number;
  aspectRatio?: "4:5" | "16:10" | "16:9" | "1:1" | "4:3" | "3:4";
  focalX?: number;
  focalY?: number;
  priority?: boolean;
  isSample?: boolean;
  placeholderLabel?: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
}) {
  const aspectClass = {
    "4:5": "aspect-[4/5]",
    "3:4": "aspect-[3/4]",
    "16:10": "aspect-[16/10]",
    "16:9": "aspect-[16/9]",
    "1:1": "aspect-square",
    "4:3": "aspect-[4/3]",
  }[aspectRatio];

  const deliveryUrl = publicId
    ? buildCloudinaryImageUrl({
        publicId,
        width,
        aspectRatio: aspectRatio === "16:9" || aspectRatio === "3:4" ? "auto" : aspectRatio,
        focalX,
        focalY,
      })
    : "";

  const src = deliveryUrl || editorialSrc || "";

  if (!src) {
    const label =
      placeholderLabel || (isSample ? "Sample image, not an available puppy" : "Photo coming soon");

    return (
      <div
        role="img"
        aria-label={altText || label}
        className={cn(
          "relative flex w-full flex-col items-center justify-center gap-3 overflow-hidden bg-cream-subtle px-6 text-center",
          aspectClass,
          className
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 border border-ink/15"
        />
        <BrandMark tone="monochrome" className="h-9 w-9 text-ink/45" />
        <span className="kicker max-w-[24ch] text-ink/75">{label}</span>
      </div>
    );
  }

  return (
    <div className={cn("relative w-full overflow-hidden bg-cream-subtle", aspectClass, className)}>
      <Image
        src={src}
        alt={altText}
        fill
        priority={priority}
        unoptimized={Boolean(deliveryUrl)}
        sizes={sizes}
        style={{ objectPosition: `${Math.round(focalX * 100)}% ${Math.round(focalY * 100)}%` }}
        className={cn("object-cover", imgClassName)}
      />
    </div>
  );
}
