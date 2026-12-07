import { requireAdminPageSession } from "@/lib/auth/session";
import { getAdminTestimonials } from "@/features/admin/service";
import { AddTestimonialForm } from "@/components/admin/AdminSectionForms";

export const dynamic = "force-dynamic";

export default async function AdminTestimonialsPage() {
  await requireAdminPageSession();
  const testimonials = await getAdminTestimonials();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-medium text-ink">Genuine Family Experiences</h1>
        <p className="mt-1 text-sm text-ink/78">
          Only real families with explicit written consent and admin approval appear on the public
          website.
        </p>
      </div>

      <AddTestimonialForm />

      <div className="space-y-4">
        {testimonials.length === 0 ? (
          <div className="rounded-xl border border-ink/14 bg-cream-elevated p-6 text-sm text-ink/72">
            No family testimonials entered yet.
          </div>
        ) : (
          testimonials.map((t) => (
            <div key={t.id} className="rounded-xl border border-ink/14 bg-cream-elevated p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-serif text-lg font-medium text-ink">
                  {t.familyName} · {t.location}
                </p>
                <div className="flex gap-2 text-xs">
                  <span className="rounded-full border border-ink/14 bg-cream px-2.5 py-0.5">
                    Consent: {t.consentVerified ? "Verified" : "Pending"}
                  </span>
                  <span className="rounded-full border border-ink/14 bg-cream px-2.5 py-0.5">
                    {t.isApproved ? "Approved" : "Hidden"}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-sm text-ink/85">&ldquo;{t.quote}&rdquo;</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
