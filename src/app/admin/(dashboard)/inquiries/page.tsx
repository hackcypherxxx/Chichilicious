import { requireAdminPageSession } from "@/lib/auth/session";
import { getAdminInquiriesAndApplications } from "@/features/admin/service";
import { getSiteSettings } from "@/features/site/service";
import { AdminInquiriesEmailHub } from "@/components/admin/AdminClientEmailStudio";

export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage() {
  await requireAdminPageSession();
  const [{ inquiries, applications, waitlist }, settings] = await Promise.all([
    getAdminInquiriesAndApplications(),
    getSiteSettings(),
  ]);

  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || "info@chichiliciouspuppies.com";
  const replyToEmail = process.env.BREVO_OWNER_EMAIL?.trim() || "chichiliciouspuppies@gmail.com";

  return (
    <AdminInquiriesEmailHub
      applications={applications}
      inquiries={inquiries}
      waitlist={waitlist}
      businessName={settings.businessName}
      physicalAddress={settings.physicalMailingAddress}
      senderEmail={senderEmail}
      replyToEmail={replyToEmail}
    />
  );
}
