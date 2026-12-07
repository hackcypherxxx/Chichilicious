import { requireAdminPageSession } from "@/lib/auth/session";
import { getSiteSettings } from "@/features/site/service";
import { SiteSettingsForm } from "@/components/admin/AdminSectionForms";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminPageSession("owner");
  const settings = await getSiteSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-ink">Business Settings</h1>
        <p className="mt-1 text-sm text-ink/78">
          Owner-level configuration: business contact details, state breeder license number, AKC
          kennel credentials, CAN-SPAM mailing address, and policy disclaimers.
        </p>
      </div>
      <SiteSettingsForm settings={settings} />
    </div>
  );
}
