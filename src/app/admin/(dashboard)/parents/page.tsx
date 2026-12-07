import { requireAdminPageSession } from "@/lib/auth/session";
import { getAdminParents } from "@/features/admin/service";
import { AdminParentsStudio } from "@/components/admin/AdminParentsStudio";

export const dynamic = "force-dynamic";

export default async function AdminParentsPage() {
  await requireAdminPageSession();
  const parents = await getAdminParents();

  return <AdminParentsStudio parents={parents} />;
}
