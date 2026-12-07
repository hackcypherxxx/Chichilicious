import "server-only";
import { desc, eq, isNull } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { getLocalStore } from "@/lib/db/local-store";
import { getPuppyBySlug } from "@/features/puppies/service";
import { getSiteSettings } from "@/features/site/service";
import { cachedServerRead } from "@/lib/cache";

export interface DashboardMetrics {
  counts: {
    available: number;
    reserved: number;
    placed: number;
    upcoming: number;
    newInquiries: number;
    pendingApplications: number;
    emailFailures: number;
  };
  inquiriesChart: { month: string; count: number }[];
  placementsChart: { month: string; count: number }[];
  recentActivity: {
    id: string;
    actorEmail: string;
    action: string;
    entityType: string;
    createdAt: Date;
  }[];
}

function buildLast6MonthsSeries(dates: Date[]): { month: string; count: number }[] {
  const now = new Date();
  const buckets: { key: string; month: string; count: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const month = d.toLocaleDateString("en-US", { month: "short" });
    buckets.push({ key, month, count: 0 });
  }
  const map = new Map(buckets.map((b) => [b.key, b]));
  for (const dt of dates) {
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const bucket = map.get(key);
    if (bucket) bucket.count += 1;
  }
  return buckets.map(({ month, count }) => ({ month, count }));
}

export async function getAdminDashboardMetrics(): Promise<DashboardMetrics> {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const activePuppies = store.puppies.filter((p) => !p.deletedAt);
    const counts = {
      available: activePuppies.filter((p) => p.status === "available").length,
      reserved: activePuppies.filter((p) => p.status === "reserved").length,
      placed: activePuppies.filter((p) => p.status === "placed").length,
      upcoming: activePuppies.filter((p) => p.status === "upcoming").length,
      newInquiries: store.inquiries.filter((i) => i.status === "new").length,
      pendingApplications: store.applications.filter(
        (a) => a.status === "new" || a.status === "contacted" || a.status === "interviewed"
      ).length,
      emailFailures: store.emailLogs.filter(
        (e) => e.status === "failed" || e.status === "bounced" || e.status === "blocked"
      ).length,
    };

    return {
      counts,
      inquiriesChart: buildLast6MonthsSeries([
        ...store.inquiries.map((i) => i.createdAt),
        ...store.applications.map((a) => a.createdAt),
      ]),
      placementsChart: buildLast6MonthsSeries(
        store.placements.filter((p) => p.status !== "cancelled").map((p) => p.createdAt)
      ),
      recentActivity: store.auditLogs.slice(0, 10),
    };
  }

  return cachedServerRead(
    "admin:dashboard:metrics",
    { ttlMs: 25_000, tags: ["admin-dashboard", "puppies", "inquiries", "placements", "emails"] },
    async () => {
      const db = getDb();
      // Single parallel wave — lightweight status-only puppy query instead of joining all photos/litters
      const [puppyStatuses, inquiries, applications, placements, emails, logs] = await Promise.all([
        db
          .select({ status: schema.puppies.status })
          .from(schema.puppies)
          .where(isNull(schema.puppies.deletedAt)),
        db
          .select({ status: schema.inquiries.status, createdAt: schema.inquiries.createdAt })
          .from(schema.inquiries),
        db
          .select({ status: schema.applications.status, createdAt: schema.applications.createdAt })
          .from(schema.applications),
        db
          .select({ status: schema.placements.status, createdAt: schema.placements.createdAt })
          .from(schema.placements),
        db.select({ status: schema.emailLog.status }).from(schema.emailLog),
        db.select().from(schema.auditLog).orderBy(desc(schema.auditLog.createdAt)).limit(10),
      ]);

      const counts = {
        available: puppyStatuses.filter((p) => p.status === "available").length,
        reserved: puppyStatuses.filter((p) => p.status === "reserved").length,
        placed: puppyStatuses.filter((p) => p.status === "placed").length,
        upcoming: puppyStatuses.filter((p) => p.status === "upcoming").length,
        newInquiries: inquiries.filter((i) => i.status === "new").length,
        pendingApplications: applications.filter(
          (a) => a.status === "new" || a.status === "contacted" || a.status === "interviewed"
        ).length,
        emailFailures: emails.filter(
          (e) => e.status === "failed" || e.status === "bounced" || e.status === "blocked"
        ).length,
      };

      return {
        counts,
        inquiriesChart: buildLast6MonthsSeries([
          ...inquiries.map((i) => i.createdAt),
          ...applications.map((a) => a.createdAt),
        ]),
        placementsChart: buildLast6MonthsSeries(
          placements.filter((p) => p.status !== "cancelled").map((p) => p.createdAt)
        ),
        recentActivity: logs.map((l) => ({
          id: l.id,
          actorEmail: l.actorEmail,
          action: l.action,
          entityType: l.entityType,
          createdAt: l.createdAt,
        })),
      };
    }
  );
}

export async function getAdminPuppyEditorData(puppyId: string) {
  if (!isDatabaseConfigured()) {
    const [parents, litters, settings] = await Promise.all([
      getAdminParents(),
      getAdminLitters(),
      getSiteSettings(),
    ]);
    const store = getLocalStore();
    const raw = store.puppies.find((p) => p.id === puppyId);
    if (!raw) return null;
    const detail = await getPuppyBySlug(raw.slug, true);
    const siblings = raw.litterId
      ? store.puppies
          .filter((p) => p.litterId === raw.litterId && p.id !== raw.id && !p.deletedAt)
          .map((s) => ({ id: s.id, name: s.name, status: s.status }))
      : [];
    const placement =
      store.placements.find((pl) => pl.puppyId === raw.id && pl.status !== "cancelled") ?? null;
    const docs = store.documents
      .filter((d) => d.puppyId === raw.id)
      .map((d) => ({
        id: d.id,
        title: d.title,
        category: d.category,
        isPublic: d.isPublic,
        createdAt: d.createdAt,
      }));
    return {
      puppy: detail,
      siblings,
      placement,
      documents: docs,
      parents,
      litters,
      settings,
    };
  }

  const db = getDb();
  // Fetch puppy + shared reference tables in parallel
  const [parents, litters, settings, rawRows] = await Promise.all([
    getAdminParents(),
    getAdminLitters(),
    getSiteSettings(),
    db.select().from(schema.puppies).where(eq(schema.puppies.id, puppyId)).limit(1),
  ]);

  const raw = rawRows[0];
  if (!raw) return null;

  const [detail, siblings, placementRows, docRows] = await Promise.all([
    getPuppyBySlug(raw.slug, true),
    raw.litterId
      ? db
          .select({
            id: schema.puppies.id,
            name: schema.puppies.name,
            status: schema.puppies.status,
          })
          .from(schema.puppies)
          .where(eq(schema.puppies.litterId, raw.litterId))
      : [],
    db
      .select()
      .from(schema.placements)
      .where(eq(schema.placements.puppyId, raw.id))
      .orderBy(desc(schema.placements.createdAt))
      .limit(1),
    db
      .select({
        id: schema.documents.id,
        title: schema.documents.title,
        category: schema.documents.category,
        isPublic: schema.documents.isPublic,
        createdAt: schema.documents.createdAt,
      })
      .from(schema.documents)
      .where(eq(schema.documents.puppyId, raw.id)),
  ]);

  return {
    puppy: detail,
    siblings: siblings.filter((s) => s.id !== raw.id),
    placement: placementRows[0] ?? null,
    documents: docRows,
    parents,
    litters,
    settings,
  };
}

export async function getAdminParents() {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    return store.parents
      .filter((p) => !p.deletedAt)
      .map((p) => {
        const asset = p.primaryPhotoId
          ? store.mediaAssets.find((m) => m.id === p.primaryPhotoId)
          : null;
        return {
          ...p,
          primaryPhoto: asset
            ? {
                id: asset.id,
                publicId: asset.publicId,
                altText: asset.altText,
                focalX: asset.focalX,
                focalY: asset.focalY,
              }
            : null,
          clearances: store.healthClearances.filter((c) => c.parentId === p.id),
        };
      });
  }

  return cachedServerRead(
    "admin:parents",
    { ttlMs: 30_000, tags: ["parents", "media"] },
    async () => {
      const db = getDb();
      const [parentRows, clearances] = await Promise.all([
        db
          .select({ parent: schema.parents, asset: schema.mediaAssets })
          .from(schema.parents)
          .leftJoin(schema.mediaAssets, eq(schema.parents.primaryPhotoId, schema.mediaAssets.id))
          .where(isNull(schema.parents.deletedAt))
          .orderBy(schema.parents.name),
        db.select().from(schema.healthClearances).orderBy(desc(schema.healthClearances.testedDate)),
      ]);
      return parentRows.map(({ parent, asset }) => ({
        ...parent,
        primaryPhoto: asset
          ? {
              id: asset.id,
              publicId: asset.publicId,
              altText: asset.altText,
              focalX: asset.focalX,
              focalY: asset.focalY,
            }
          : null,
        clearances: clearances.filter((c) => c.parentId === parent.id),
      }));
    }
  );
}

export async function getAdminLitters() {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    return store.litters.map((l) => {
      const asset = l.primaryPhotoId
        ? store.mediaAssets.find((m) => m.id === l.primaryPhotoId)
        : null;
      return {
        ...l,
        primaryPhoto: asset
          ? {
              id: asset.id,
              publicId: asset.publicId,
              altText: asset.altText,
              focalX: asset.focalX,
              focalY: asset.focalY,
            }
          : null,
        sireName: store.parents.find((p) => p.id === l.sireId)?.name ?? null,
        damName: store.parents.find((p) => p.id === l.damId)?.name ?? null,
        puppyCount: store.puppies.filter((p) => p.litterId === l.id && !p.deletedAt).length,
      };
    });
  }

  return cachedServerRead(
    "admin:litters",
    { ttlMs: 30_000, tags: ["litters", "parents", "puppies", "media"] },
    async () => {
      const db = getDb();
      const [litterRows, parents, puppies] = await Promise.all([
        db
          .select({ litter: schema.litters, asset: schema.mediaAssets })
          .from(schema.litters)
          .leftJoin(schema.mediaAssets, eq(schema.litters.primaryPhotoId, schema.mediaAssets.id))
          .orderBy(desc(schema.litters.createdAt)),
        db.select({ id: schema.parents.id, name: schema.parents.name }).from(schema.parents),
        db
          .select({ id: schema.puppies.id, litterId: schema.puppies.litterId })
          .from(schema.puppies)
          .where(isNull(schema.puppies.deletedAt)),
      ]);
      const pMap = new Map(parents.map((p) => [p.id, p.name]));
      return litterRows.map(({ litter: l, asset }) => ({
        ...l,
        primaryPhoto: asset
          ? {
              id: asset.id,
              publicId: asset.publicId,
              altText: asset.altText,
              focalX: asset.focalX,
              focalY: asset.focalY,
            }
          : null,
        sireName: l.sireId ? (pMap.get(l.sireId) ?? null) : null,
        damName: l.damId ? (pMap.get(l.damId) ?? null) : null,
        puppyCount: puppies.filter((p) => p.litterId === l.id).length,
      }));
    }
  );
}

export async function getAdminInquiriesAndApplications() {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const puppyNameMap = new Map(store.puppies.map((p) => [p.id, p.name]));
    return {
      inquiries: store.inquiries.map((i) => ({
        ...i,
        puppyName: i.puppyId ? (puppyNameMap.get(i.puppyId) ?? null) : null,
      })),
      applications: store.applications.map((a) => ({
        ...a,
        puppyName: a.puppyId ? (puppyNameMap.get(a.puppyId) ?? null) : null,
      })),
      waitlist: store.waitlistConsents,
    };
  }

  return cachedServerRead(
    "admin:inquiries-all",
    { ttlMs: 20_000, tags: ["inquiries", "puppies"] },
    async () => {
      const db = getDb();
      const [inquiries, applications, waitlist, puppies] = await Promise.all([
        db.select().from(schema.inquiries).orderBy(desc(schema.inquiries.createdAt)),
        db.select().from(schema.applications).orderBy(desc(schema.applications.createdAt)),
        db
          .select()
          .from(schema.newsletterConsents)
          .orderBy(desc(schema.newsletterConsents.createdAt)),
        db.select({ id: schema.puppies.id, name: schema.puppies.name }).from(schema.puppies),
      ]);
      const puppyNameMap = new Map(puppies.map((p) => [p.id, p.name]));
      return {
        inquiries: inquiries.map((i) => ({
          ...i,
          puppyName: i.puppyId ? (puppyNameMap.get(i.puppyId) ?? null) : null,
        })),
        applications: applications.map((a) => ({
          ...a,
          puppyName: a.puppyId ? (puppyNameMap.get(a.puppyId) ?? null) : null,
        })),
        waitlist,
      };
    }
  );
}

export async function getAdminPlacements() {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    return store.placements.map((pl) => ({
      ...pl,
      puppyName: store.puppies.find((p) => p.id === pl.puppyId)?.name ?? "Unknown",
    }));
  }

  return cachedServerRead(
    "admin:placements",
    { ttlMs: 25_000, tags: ["placements", "puppies"] },
    async () => {
      const db = getDb();
      const rows = await db
        .select({ placement: schema.placements, puppyName: schema.puppies.name })
        .from(schema.placements)
        .innerJoin(schema.puppies, eq(schema.placements.puppyId, schema.puppies.id))
        .orderBy(desc(schema.placements.createdAt));
      return rows.map((r) => ({ ...r.placement, puppyName: r.puppyName }));
    }
  );
}

export async function getAdminTestimonials() {
  if (!isDatabaseConfigured()) {
    return getLocalStore().testimonials;
  }

  return cachedServerRead(
    "admin:testimonials",
    { ttlMs: 30_000, tags: ["testimonials"] },
    async () => {
      const db = getDb();
      return db.select().from(schema.testimonials).orderBy(desc(schema.testimonials.createdAt));
    }
  );
}

export async function getAdminMediaLibrary() {
  if (!isDatabaseConfigured()) {
    return getLocalStore().mediaAssets;
  }

  return cachedServerRead("admin:media", { ttlMs: 30_000, tags: ["media"] }, async () => {
    const db = getDb();
    return db.select().from(schema.mediaAssets).orderBy(desc(schema.mediaAssets.createdAt));
  });
}

export async function getAdminEmailLog() {
  if (!isDatabaseConfigured()) {
    return getLocalStore().emailLogs;
  }

  return cachedServerRead("admin:emails", { ttlMs: 25_000, tags: ["emails"] }, async () => {
    const db = getDb();
    return db.select().from(schema.emailLog).orderBy(desc(schema.emailLog.createdAt)).limit(200);
  });
}
