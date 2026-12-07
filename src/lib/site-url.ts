/**
 * Resolves the canonical public base URL across local development,
 * Vercel preview deployments, and custom production domains.
 */
export function getSiteUrl(): string {
  const explicit = process.env.SITE_URL?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit && explicit !== "http://localhost:3000") {
    return explicit.replace(/\/+$/, "");
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    const normalized = vercelProd.startsWith("http") ? vercelProd : `https://${vercelProd}`;
    return normalized.replace(/\/+$/, "");
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const normalized = vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`;
    return normalized.replace(/\/+$/, "");
  }

  return (explicit || "http://localhost:3000").replace(/\/+$/, "");
}
