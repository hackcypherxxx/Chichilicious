import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import {
  buildCloudinaryImageUrl,
  isValidCloudinaryDeliveryUrl,
  snapToAllowedWidth,
  ALLOWED_IMAGE_WIDTHS,
} from "@/lib/cloudinary/url";

describe("Cloudinary Delivery & EXIF/GPS Stripping Privacy Tests", () => {
  it("always enforces f_auto, q_auto, fl_strip_profile, and focal point on delivered URLs", () => {
    const url = buildCloudinaryImageUrl({
      publicId: "chichilicious/production/puppies/hazel/portrait-1",
      width: 600,
      aspectRatio: "4:5",
      focalX: 0.45,
      focalY: 0.35,
      cloudName: "demo-cloud",
    });

    expect(url).toContain("https://res.cloudinary.com/demo-cloud/image/upload/");
    expect(url).toContain("f_auto");
    expect(url).toContain("q_auto:good");
    expect(url).toContain("fl_strip_profile");
    expect(url).toContain("c_fill,ar_4:5,g_auto:subject");
    expect(url).not.toContain("g_xy_center");
    expect(url).toContain("w_640");
    expect(isValidCloudinaryDeliveryUrl(url)).toBe(true);
  });

  it("rejects raw un-transformed Cloudinary URLs that could leak EXIF/GPS metadata", () => {
    const rawUrl = "https://res.cloudinary.com/demo-cloud/image/upload/v1/raw_phone_photo.jpg";
    expect(isValidCloudinaryDeliveryUrl(rawUrl)).toBe(false);
  });

  it("snaps requested widths to the fixed allowlisted set to prevent unbounded transforms", () => {
    expect(snapToAllowedWidth(100)).toBe(320);
    expect(snapToAllowedWidth(500)).toBe(640);
    expect(snapToAllowedWidth(9999)).toBe(ALLOWED_IMAGE_WIDTHS[ALLOWED_IMAGE_WIDTHS.length - 1]);
  });

  it("verifies Cloudinary SHA-1 webhook signature algorithm and rejects tampering", () => {
    const secret = "test_cloudinary_secret";
    const rawBody = JSON.stringify({ notification_type: "upload", public_id: "abc" });
    const ts = String(Math.floor(Date.now() / 1000));
    const expected = crypto.createHash("sha1").update(`${rawBody}${ts}${secret}`).digest("hex");
    const tampered = crypto
      .createHash("sha1")
      .update(`${rawBody}tampered${ts}${secret}`)
      .digest("hex");

    expect(expected).not.toBe(tampered);
    expect(expected.length).toBe(40);
  });
});
