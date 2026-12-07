"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { publicApplicationSchema } from "@/lib/validation/schemas";
import { submitPublicApplicationAction } from "@/features/inquiries/actions";
import { Button } from "@/components/ui/Button";
import type { z } from "zod";

type ApplicationValues = z.input<typeof publicApplicationSchema>;

export function ApplicationForm({
  puppies,
  defaultPuppyId,
}: {
  puppies: { id: string; name: string; status: string }[];
  defaultPuppyId?: string;
}) {
  const [serverResult, setServerResult] = React.useState<{ ok: boolean; message: string } | null>(
    null
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationValues>({
    resolver: zodResolver(publicApplicationSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      cityState: "",
      puppyId: defaultPuppyId || "",
      householdSummary: "",
      experienceWithChihuahuas: "",
      vetReference: "",
      preferredSex: "no_preference",
      preferredCoat: "no_preference",
      timeline: "",
      waitlistOptIn: false,
      website: "",
      turnstileToken: "",
    },
  });

  const onSubmit = async (values: ApplicationValues) => {
    setServerResult(null);
    const res = await submitPublicApplicationAction(values);
    setServerResult({ ok: res.ok, message: res.message });
    if (res.ok) reset();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <div className="hidden" aria-hidden="true">
        <label htmlFor="app-website">Website</label>
        <input id="app-website" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="app-fullName" className="block text-sm font-medium text-ink">
            Full Name *
          </label>
          <input
            id="app-fullName"
            type="text"
            autoComplete="name"
            required
            aria-invalid={!!errors.fullName}
            {...register("fullName")}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
          />
          {errors.fullName ? (
            <p role="alert" className="mt-1 text-sm text-danger">
              {errors.fullName.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="app-email" className="block text-sm font-medium text-ink">
            Email Address *
          </label>
          <input
            id="app-email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={!!errors.email}
            {...register("email")}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
          />
          {errors.email ? (
            <p role="alert" className="mt-1 text-sm text-danger">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="app-phone" className="block text-sm font-medium text-ink">
            Phone Number *
          </label>
          <input
            id="app-phone"
            type="tel"
            autoComplete="tel"
            required
            aria-invalid={!!errors.phone}
            {...register("phone")}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
          />
          {errors.phone ? (
            <p role="alert" className="mt-1 text-sm text-danger">
              {errors.phone.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="app-cityState" className="block text-sm font-medium text-ink">
            City &amp; State *
          </label>
          <input
            id="app-cityState"
            type="text"
            required
            aria-invalid={!!errors.cityState}
            {...register("cityState")}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
          />
          {errors.cityState ? (
            <p role="alert" className="mt-1 text-sm text-danger">
              {errors.cityState.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="app-puppyId" className="block text-sm font-medium text-ink">
            Specific Puppy (Optional)
          </label>
          <select
            id="app-puppyId"
            {...register("puppyId")}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
          >
            <option value="">Open to upcoming / best match</option>
            {puppies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.status})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="app-preferredSex" className="block text-sm font-medium text-ink">
            Preferred Sex
          </label>
          <select
            id="app-preferredSex"
            {...register("preferredSex")}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
          >
            <option value="no_preference">No preference</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </div>

        <div>
          <label htmlFor="app-preferredCoat" className="block text-sm font-medium text-ink">
            Preferred Coat
          </label>
          <select
            id="app-preferredCoat"
            {...register("preferredCoat")}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
          >
            <option value="no_preference">No preference</option>
            <option value="smooth">Smooth Coat</option>
            <option value="long">Long Coat</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="app-household" className="block text-sm font-medium text-ink">
          Your Household &amp; Daily Routine *
        </label>
        <textarea
          id="app-household"
          rows={4}
          required
          aria-invalid={!!errors.householdSummary}
          {...register("householdSummary")}
          className="mt-1.5 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
          placeholder="Who lives in your home (including children and their ages, or other pets), your typical workday schedule, and your home environment."
        />
        {errors.householdSummary ? (
          <p role="alert" className="mt-1 text-sm text-danger">
            {errors.householdSummary.message}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="app-experience" className="block text-sm font-medium text-ink">
          Experience with Chihuahuas or Companion Breeds *
        </label>
        <textarea
          id="app-experience"
          rows={3}
          required
          aria-invalid={!!errors.experienceWithChihuahuas}
          {...register("experienceWithChihuahuas")}
          className="mt-1.5 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
          placeholder="First-time Chihuahua families are very welcome — tell us what drew you to the breed."
        />
        {errors.experienceWithChihuahuas ? (
          <p role="alert" className="mt-1 text-sm text-danger">
            {errors.experienceWithChihuahuas.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="app-vet" className="block text-sm font-medium text-ink">
            Veterinary Clinic Reference (Optional)
          </label>
          <input
            id="app-vet"
            type="text"
            {...register("vetReference")}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
            placeholder="Clinic name and city"
          />
        </div>
        <div>
          <label htmlFor="app-timeline" className="block text-sm font-medium text-ink">
            Ideal Timeline
          </label>
          <input
            id="app-timeline"
            type="text"
            {...register("timeline")}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-base text-ink"
            placeholder="e.g. Ready now, or looking for Spring/Summer"
          />
        </div>
      </div>

      <div className="rounded-lg border border-ink/14 bg-cream p-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            {...register("waitlistOptIn")}
            className="mt-1 h-4 w-4 accent-burnt-orange"
          />
          <span className="text-sm text-ink">
            <strong>Optional:</strong> Send me double opt-in confirmation emails when upcoming
            litters are announced. You can unsubscribe at any time.
          </span>
        </label>
      </div>

      {serverResult ? (
        <div
          role={serverResult.ok ? "status" : "alert"}
          className={
            serverResult.ok
              ? "rounded-lg border border-burnt-orange/40 bg-cream p-4 text-sm text-ink"
              : "rounded-lg border border-danger/30 bg-danger-surface p-4 text-sm text-danger"
          }
        >
          {serverResult.message}
        </div>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting} size="lg">
          {isSubmitting ? "Submitting Application..." : "Submit Family Application"}
        </Button>
      </div>
    </form>
  );
}
