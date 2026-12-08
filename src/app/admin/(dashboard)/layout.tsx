import type { Metadata } from "next";
import { requireAdminPageSession } from "@/lib/auth/session";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Breeder Studio",
    template: "%s | Chichilicious Studio",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminPageSession();
  return <AdminShell user={user}>{children}</AdminShell>;
}
