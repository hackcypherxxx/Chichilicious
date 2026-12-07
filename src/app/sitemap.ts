import type { MetadataRoute } from "next";
import { getPublicPuppies } from "@/features/puppies/service";
import { getPublicParents } from "@/features/parents/service";
import { getSiteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();

  const staticRoutes = [
    "",
    "/puppies",
    "/parents",
    "/upcoming-litters",
    "/breeding-philosophy",
    "/health-standards",
    "/puppy-development",
    "/placement-process",
    "/family-experiences",
    "/faq",
    "/apply",
    "/legal/privacy",
    "/legal/terms",
    "/legal/health-guarantee",
    "/legal/deposit-policy",
    "/legal/delivery-policy",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency:
      route === "" || route === "/puppies" ? ("daily" as const) : ("weekly" as const),
    priority: route === "" ? 1 : route === "/puppies" ? 0.9 : 0.7,
  }));

  try {
    const [{ puppies }, parents] = await Promise.all([
      getPublicPuppies({ statuses: ["available", "reserved", "placed", "upcoming"] }),
      getPublicParents(),
    ]);

    const puppyRoutes = puppies.map((p) => ({
      url: `${baseUrl}/puppies/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.85,
    }));

    const parentRoutes = parents.map((p) => ({
      url: `${baseUrl}/parents/${p.slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.75,
    }));

    return [...staticRoutes, ...puppyRoutes, ...parentRoutes];
  } catch {
    return staticRoutes;
  }
}
