import { requireAdminPageSession } from "@/lib/auth/session";
import { getSiteSettings } from "@/features/site/service";
import { SiteSettingsForm } from "@/components/admin/AdminSectionForms";

export const dynamic = "force-dynamic";

export default async function AdminSiteContentPage() {
  await requireAdminPageSession();
  const settings = await getSiteSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-ink">
          Site Content &amp; Editorial Copy
        </h1>
        <p className="mt-1 text-sm text-ink/78">
          Update brand messaging, hero photo credit, placement fee guidance, deposit summary, and
          legal notices shown across the public website.
        </p>
      </div>
      <SiteSettingsForm settings={settings} />
    </div>
  );
}
