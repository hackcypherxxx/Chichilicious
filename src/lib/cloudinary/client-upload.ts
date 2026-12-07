"use client";

export interface UploadedCloudinaryImage {
  publicId: string;
  version: number;
  width: number;
  height: number;
  format: string;
  bytes: number;
  folder: string;
  deliveryType: "upload" | "authenticated";
  isLocalPreview: boolean;
}

/**
 * Reusable signed browser -> Cloudinary direct image uploader.
 * Requests a short-lived HMAC signature from `/api/cloudinary/sign`,
 * appends all signed parameters (`allowed_formats`, `type`, `transformation`, `upload_preset`),
 * streams live percentage progress, and falls back cleanly only in local preview mode (no Cloudinary configured).
 */
export async function uploadSignedCloudinaryImage(params: {
  scopeType: "puppy" | "parent" | "litter" | "site";
  slug?: string;
  file: File;
  onProgress?: (percent: number, label: string) => void;
}): Promise<{ ok: true; data: UploadedCloudinaryImage } | { ok: false; error: string }> {
  params.onProgress?.(12, "Requesting signed Cloudinary upload token...");

  let signRes: Response;
  try {
    signRes = await fetch("/api/cloudinary/sign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        scopeType: params.scopeType,
        slug: params.slug,
        resourceType: "image",
      }),
    });
  } catch {
    return { ok: false, error: "Network error contacting upload signing service." };
  }

  if (signRes.ok) {
    const { upload } = (await signRes.json()) as {
      upload: {
        cloudName: string;
        apiKey: string;
        timestamp: number;
        signature: string;
        folder: string;
        publicId: string;
        uploadPreset: string;
        deliveryType: "upload" | "authenticated";
        allowedFormats: string[];
        transformation?: string;
      };
    };

    const form = new FormData();
    form.append("file", params.file);
    form.append("api_key", upload.apiKey);
    form.append("timestamp", String(upload.timestamp));
    form.append("signature", upload.signature);
    form.append("folder", upload.folder);
    form.append("public_id", upload.publicId);
    form.append("upload_preset", upload.uploadPreset);
    form.append("type", upload.deliveryType || "upload");
    if (upload.allowedFormats?.length) {
      form.append("allowed_formats", upload.allowedFormats.join(","));
    }
    if (upload.transformation) {
      form.append("transformation", upload.transformation);
    }

    params.onProgress?.(24, "Uploading portrait to Cloudinary (stripping EXIF/GPS)...");

    try {
      const cldJson = await new Promise<{
        public_id: string;
        version: number;
        width: number;
        height: number;
        format: string;
        bytes: number;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `https://api.cloudinary.com/v1_1/${upload.cloudName}/image/upload`);
        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable && evt.total > 0) {
            const ratio = evt.loaded / evt.total;
            const pct = Math.min(88, Math.round(24 + ratio * 64));
            params.onProgress?.(pct, "Uploading portrait to Cloudinary...");
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch {
              reject(new Error("Invalid response from Cloudinary."));
            }
          } else {
            let detail = "Cloudinary upload failed.";
            try {
              const parsedErr = JSON.parse(xhr.responseText) as { error?: { message?: string } };
              if (parsedErr?.error?.message) {
                detail = `Cloudinary upload failed: ${parsedErr.error.message}`;
              }
            } catch {
              // Ignore non-JSON body
            }
            reject(new Error(detail));
          }
        };
        xhr.onerror = () => reject(new Error("Network error uploading to Cloudinary."));
        xhr.send(form);
      });

      return {
        ok: true,
        data: {
          publicId: cldJson.public_id,
          version: cldJson.version,
          width: cldJson.width,
          height: cldJson.height,
          format: cldJson.format,
          bytes: cldJson.bytes,
          folder: upload.folder,
          deliveryType: upload.deliveryType || "upload",
          isLocalPreview: false,
        },
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Cloudinary upload failed.",
      };
    }
  }

  // Only fall back to simulated local preview ID when server reports 503 (Cloudinary unconfigured)
  if (signRes.status !== 503) {
    let errText = "Unable to authorize photo upload.";
    try {
      const json = (await signRes.json()) as { error?: string };
      if (json.error) errText = json.error;
    } catch {
      // Ignore
    }
    return { ok: false, error: errText };
  }

  params.onProgress?.(68, "Attaching portrait in local preview mode...");
  const scopeFolder =
    params.scopeType === "parent"
      ? "parents"
      : params.scopeType === "litter"
        ? "litters"
        : "puppies";
  const safeSlug = params.slug || "unassigned";
  const simulatedPublicId = `chichilicious/local/${scopeFolder}/${safeSlug}/${Date.now()}-${params.file.name.replace(/[^a-z0-9]/gi, "").slice(0, 16)}`;

  return {
    ok: true,
    data: {
      publicId: simulatedPublicId,
      version: 1,
      width: 1200,
      height: 1500,
      format: "webp",
      bytes: params.file.size,
      folder: `chichilicious/local/${scopeFolder}/${safeSlug}`,
      deliveryType: "upload",
      isLocalPreview: true,
    },
  };
}
