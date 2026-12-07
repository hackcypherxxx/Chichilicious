import { requireAdminPageSession } from "@/lib/auth/session";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminPageSession();
  return <AdminShell user={user}>{children}</AdminShell>;
}
