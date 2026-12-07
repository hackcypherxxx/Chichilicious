import { requireAdminPageSession } from "@/lib/auth/session";
import { getAdminMediaLibrary } from "@/features/admin/service";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminMediaLibraryPage() {
  await requireAdminPageSession();
  const assets = await getAdminMediaLibrary();
  const realCount = assets.filter((a) => a.isRealInventoryPhoto).length;
  const privateCount = assets.filter((a) => a.deliveryType !== "upload").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-ink/18 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="kicker text-ink/72">Cloudinary Asset Archive</p>
          <h1 className="mt-2 font-serif text-4xl font-normal text-ink sm:text-5xl">
            Media Library
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 rounded-[5px] border border-ink/18 bg-cream-elevated px-4 py-2 text-xs font-medium text-ink">
          <ShieldCheck className="h-4 w-4 text-burnt-orange" aria-hidden="true" />
          <span>EXIF/GPS Stripping Active on All Uploads</span>
        </div>
      </div>

      {/* Contact Sheet Metrics */}
      <div className="grid grid-cols-3 divide-x divide-ink/12 rounded-[6px] border border-ink/15 bg-cream-elevated">
        <div className="p-5">
          <p className="kicker text-ink/72">Total Assets</p>
          <p className="mt-2 font-serif text-4xl font-light text-ink tabular-ledger">
            {assets.length}
          </p>
        </div>
        <div className="p-5">
          <p className="kicker text-ink/72">Real Inventory</p>
          <p className="mt-2 font-serif text-4xl font-light text-ink tabular-ledger">{realCount}</p>
        </div>
        <div className="p-5">
          <p className="kicker text-ink/72">Private Signed Docs</p>
          <p className="mt-2 font-serif text-4xl font-light text-ink tabular-ledger">
            {privateCount}
          </p>
        </div>
      </div>

      {assets.length === 0 ? (
        <div className="rounded-[6px] border border-ink/15 bg-cream-elevated p-14 text-center">
          <p className="font-serif text-3xl font-normal text-ink">Your contact sheet is ready.</p>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ink/78">
            Upload real puppy portraits inside any puppy profile&apos;s Photographs studio (Tab 2).
            Every upload uses a short-lived signed Cloudinary signature with automatic EXIF/GPS
            stripping and required alt text.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {assets.map((asset) => (
            <article
              key={asset.id}
              className="overflow-hidden rounded-[6px] border border-ink/15 bg-cream-elevated"
            >
              <EditorialPhoto
                publicId={asset.publicId}
                altText={asset.altText}
                aspectRatio="4:5"
                width={320}
                focalX={asset.focalX}
                focalY={asset.focalY}
              />
              <div className="space-y-1.5 p-4 text-xs">
                <p className="line-clamp-2 font-medium text-ink">{asset.altText}</p>
                <p className="truncate font-mono text-[11px] text-ink/72">{asset.folder}</p>
                <div className="flex items-center justify-between border-t border-ink/14 pt-2 text-[11px] uppercase tracking-wider text-ink/72">
                  <span>
                    {asset.format} · {Math.round(asset.bytes / 1024)} KB
                  </span>
                  <span>{asset.deliveryType}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
