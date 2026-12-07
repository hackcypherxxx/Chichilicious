import { requireAdminPageSession } from "@/lib/auth/session";
import { getAdminEmailLog } from "@/features/admin/service";
import { getSiteSettings } from "@/features/site/service";
import { QuickComposeEmailButton } from "@/components/admin/AdminClientEmailStudio";
import { formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminEmailLogPage() {
  await requireAdminPageSession();
  const [logs, settings] = await Promise.all([getAdminEmailLog(), getSiteSettings()]);
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || "info@chichiliciouspuppies.com";
  const replyToEmail = process.env.BREVO_OWNER_EMAIL?.trim() || "chichiliciouspuppies@gmail.com";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-ink/14 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="kicker text-burnt-orange-text">Brevo Transactional Mail</p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal text-ink sm:text-4xl">
            Email Log &amp; <span className="italic font-light">Client Composer</span>
          </h1>
          <p className="mt-1 text-sm text-ink/78">
            Every automated confirmation, premade template, and custom email is logged here and
            synced via Brevo webhooks.
          </p>
        </div>
        <QuickComposeEmailButton
          businessName={settings.businessName}
          physicalAddress={settings.physicalMailingAddress}
          senderEmail={senderEmail}
          replyToEmail={replyToEmail}
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-ink/14 bg-cream-elevated">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-ink/14 bg-cream text-xs uppercase text-ink/72">
            <tr>
              <th className="px-4 py-3">Recipient</th>
              <th className="px-4 py-3">Subject &amp; Template</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Brevo Message ID</th>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Error Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/12">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-ink/72">
                  No transactional emails logged yet.
                </td>
              </tr>
            ) : (
              logs.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-medium">{row.recipientEmail}</td>
                  <td className="max-w-xs px-4 py-3">
                    <p className="truncate font-medium text-ink">{row.subject}</p>
                    <p className="text-[11px] text-ink/60">{row.templateKey}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        row.status === "failed" ||
                        row.status === "bounced" ||
                        row.status === "blocked"
                          ? "rounded-full bg-danger-surface px-2.5 py-0.5 text-xs font-medium capitalize text-danger"
                          : "rounded-full border border-ink/14 bg-cream px-2.5 py-0.5 text-xs font-medium capitalize text-ink"
                      }
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-ink/72">
                    {row.brevoMessageId || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs">{formatShortDate(row.createdAt)}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-xs text-danger">
                    {row.errorDetails || "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
