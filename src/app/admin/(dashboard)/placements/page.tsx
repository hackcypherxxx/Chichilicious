import Link from "next/link";
import { requireAdminPageSession } from "@/lib/auth/session";
import { getAdminPlacements } from "@/features/admin/service";
import { formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPlacementsPage() {
  await requireAdminPageSession();
  const placements = await getAdminPlacements();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-ink">Families &amp; Placements</h1>
        <p className="mt-1 text-sm text-ink/78">
          Each puppy may have at most one active or completed placement (enforced in Postgres).
          Assign or edit placements inside each puppy&apos;s Tab 6 editor.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-ink/14 bg-cream-elevated">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/14 bg-cream text-xs uppercase text-ink/72">
            <tr>
              <th className="px-4 py-3">Puppy</th>
              <th className="px-4 py-3">Family</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Contract</th>
              <th className="px-4 py-3">Delivery</th>
              <th className="px-4 py-3">Go-Home Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/12">
            {placements.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-ink/72">
                  No placements recorded yet. Open a puppy profile to record a reservation or
                  placement.
                </td>
              </tr>
            ) : (
              placements.map((pl) => (
                <tr key={pl.id}>
                  <td className="px-4 py-3 font-medium">
                    <Link
                      href={`/admin/puppies/${pl.puppyId}`}
                      className="text-burnt-orange-text hover:underline"
                    >
                      {pl.puppyName}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <div>{pl.familyName}</div>
                    <div className="text-xs text-ink/72">{pl.familyEmail}</div>
                  </td>
                  <td className="px-4 py-3 capitalize">{pl.status}</td>
                  <td className="px-4 py-3 capitalize">{pl.contractStatus}</td>
                  <td className="px-4 py-3 capitalize">
                    {(pl.deliveryMethod || "pickup").replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3">{formatShortDate(pl.goHomeDate)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
