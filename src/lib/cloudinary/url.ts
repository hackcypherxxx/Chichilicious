/**
 * Client-safe Cloudinary delivery URL builder and Next.js image loader.
 *
 * Security & Privacy Rules:
 * - NEVER exposes API secrets or raw un-transformed original URLs.
 * - Enforces fixed width buckets to prevent unbounded transformation abuse.
 * - Applies f_auto, q_auto, fl_strip_profile (strips EXIF/GPS metadata), and c_fill with focal point gravity.
 */

export const ALLOWED_IMAGE_WIDTHS = [320, 480, 640, 800, 1200, 1600] as const;

export function snapToAllowedWidth(requestedWidth: number): number {
  for (const w of ALLOWED_IMAGE_WIDTHS) {
    if (requestedWidth <= w) return w;
  }
  return ALLOWED_IMAGE_WIDTHS[ALLOWED_IMAGE_WIDTHS.length - 1] ?? 1600;
}

export interface CloudinaryTransformOptions {
  publicId: string;
  width: number;
  aspectRatio?: "4:5" | "16:10" | "1:1" | "4:3" | "auto";
  focalX?: number;
  focalY?: number;
  cloudName?: string;
  blurPlaceholder?: boolean;
}

export function buildCloudinaryImageUrl(opts: CloudinaryTransformOptions): string {
  const envPublicCloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const validEnvPublic =
    envPublicCloud && envPublicCloud !== "your-cloud-name" ? envPublicCloud : undefined;
  const cloudName = opts.cloudName || validEnvPublic || process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName || cloudName === "your-cloud-name") {
    return "";
  }

  const cleanPublicId = opts.publicId.replace(/^\/+/, "");
  const snappedWidth = opts.blurPlaceholder ? 32 : snapToAllowedWidth(opts.width);

  const transforms: string[] = ["f_auto", opts.blurPlaceholder ? "q_auto:low" : "q_auto:good"];

  // Strip EXIF/IPTC/GPS profile data on EVERY delivered derivative
  transforms.push("fl_strip_profile");

  if (opts.blurPlaceholder) {
    transforms.push("e_blur:600");
  }

  if (opts.aspectRatio && opts.aspectRatio !== "auto") {
    const arMap: Record<string, string> = {
      "4:5": "ar_4:5",
      "16:10": "ar_16:10",
      "1:1": "ar_1:1",
      "4:3": "ar_4:3",
    };
    const ar = arMap[opts.aspectRatio];
    if (ar) {
      transforms.push("c_fill", ar, "g_auto:subject");
    } else {
      transforms.push("g_auto:subject");
    }
  } else {
    transforms.push("c_limit");
  }

  transforms.push(`w_${snappedWidth}`);

  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/${transforms.join(",")}/${cleanPublicId}`;
}

export function buildCloudinaryBlurDataUrl(
  publicId: string,
  focalX?: number,
  focalY?: number,
  cloudName?: string
): string {
  return buildCloudinaryImageUrl({
    publicId,
    width: 32,
    aspectRatio: "4:5",
    focalX,
    focalY,
    cloudName,
    blurPlaceholder: true,
  });
}

export function isValidCloudinaryDeliveryUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "res.cloudinary.com" &&
      parsed.pathname.includes("fl_strip_profile") &&
      parsed.pathname.includes("f_auto") &&
      parsed.pathname.includes("q_auto")
    );
  } catch {
    return false;
  }
}
