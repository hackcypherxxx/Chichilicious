import { requireAdminPageSession } from "@/lib/auth/session";
import { getAdminLitters, getAdminParents } from "@/features/admin/service";
import { AdminLittersStudio } from "@/components/admin/AdminLittersStudio";

export const dynamic = "force-dynamic";

export default async function AdminLittersPage() {
  await requireAdminPageSession();
  const [litters, parents] = await Promise.all([getAdminLitters(), getAdminParents()]);

  const sires = parents.filter((p) => p.sex === "male").map((p) => ({ id: p.id, name: p.name }));
  const dams = parents.filter((p) => p.sex === "female").map((p) => ({ id: p.id, name: p.name }));

  return <AdminLittersStudio litters={litters} sires={sires} dams={dams} />;
}
