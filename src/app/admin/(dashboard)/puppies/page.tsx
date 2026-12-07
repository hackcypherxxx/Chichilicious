import { requireAdminPageSession } from "@/lib/auth/session";
import { getAllAdminPuppies } from "@/features/puppies/service";
import { PuppiesManagerClient } from "@/components/admin/PuppiesManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminPuppiesPage() {
  await requireAdminPageSession();
  const puppies = await getAllAdminPuppies(false);
  return <PuppiesManagerClient initialPuppies={puppies} />;
}
