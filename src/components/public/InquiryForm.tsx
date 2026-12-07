"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { panelFadeVariants } from "@/lib/motion";
import { publicInquirySchema } from "@/lib/validation/schemas";
import { submitPublicInquiryAction } from "@/features/inquiries/actions";
import { Button } from "@/components/ui/Button";
import type { z } from "zod";

type InquiryValues = z.input<typeof publicInquirySchema>;

export function InquiryForm({
  defaultPuppyId,
  defaultPuppyName,
  defaultLitterId,
  compact = false,
}: {
  defaultPuppyId?: string;
  defaultPuppyName?: string;
  defaultLitterId?: string;
  compact?: boolean;
}) {
  const [serverResult, setServerResult] = React.useState<{ ok: boolean; message: string } | null>(
    null
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InquiryValues>({
    resolver: zodResolver(publicInquirySchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      location: "",
      preferredContact: "email",
      puppyId: defaultPuppyId || "",
      litterId: defaultLitterId || "",
      message: defaultPuppyName
        ? `Hello, we would love to learn more about ${defaultPuppyName} and your placement process.`
        : "",
      website: "",
      turnstileToken: "",
    },
  });

  const onSubmit = async (values: InquiryValues) => {
    setServerResult(null);
    const res = await submitPublicInquiryAction(values);
    setServerResult({ ok: res.ok, message: res.message });
    if (res.ok) reset();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-7">
      <div className="hidden" aria-hidden="true">
        <label htmlFor="inquiry-website">Website</label>
        <input id="inquiry-website" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      <input type="hidden" {...register("puppyId")} />
      <input type="hidden" {...register("litterId")} />

      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div>
          <label htmlFor="inq-fullName" className="kicker block text-ink/78">
            Full Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="inq-fullName"
            type="text"
            autoComplete="name"
            required
            aria-invalid={!!errors.fullName}
            aria-describedby={errors.fullName ? "inq-fullName-err" : undefined}
            {...register("fullName")}
            className="input-editorial mt-1"
            placeholder="Your full name"
          />
          {errors.fullName ? (
            <p id="inq-fullName-err" role="alert" className="mt-1.5 text-sm text-danger">
              {errors.fullName.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="inq-email" className="kicker block text-ink/78">
            Email Address <span aria-hidden="true">*</span>
          </label>
          <input
            id="inq-email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "inq-email-err" : undefined}
            {...register("email")}
            className="input-editorial mt-1"
            placeholder="you@example.com"
          />
          {errors.email ? (
            <p id="inq-email-err" role="alert" className="mt-1.5 text-sm text-danger">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="inq-phone" className="kicker block text-ink/78">
            Phone Number
          </label>
          <input
            id="inq-phone"
            type="tel"
            autoComplete="tel"
            {...register("phone")}
            className="input-editorial mt-1"
            placeholder="Optional"
          />
        </div>

        <div>
          <label htmlFor="inq-location" className="kicker block text-ink/78">
            City &amp; State
          </label>
          <input
            id="inq-location"
            type="text"
            autoComplete="address-level2"
            {...register("location")}
            className="input-editorial mt-1"
            placeholder="Where you call home"
          />
        </div>
      </div>

      <div>
        <label htmlFor="inq-message" className="kicker block text-ink/78">
          Your Note <span aria-hidden="true">*</span>
        </label>
        <textarea
          id="inq-message"
          rows={compact ? 4 : 5}
          required
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? "inq-message-err" : undefined}
          {...register("message")}
          className="input-editorial mt-1 min-h-28 resize-y"
          placeholder="Tell us about your household, daily rhythm, and what drew you to an American Chihuahua."
        />
        {errors.message ? (
          <p id="inq-message-err" role="alert" className="mt-1.5 text-sm text-danger">
            {errors.message.message}
          </p>
        ) : null}
      </div>

      <AnimatePresence mode="wait">
        {serverResult ? (
          <motion.div
            key={serverResult.message}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={panelFadeVariants}
            role={serverResult.ok ? "status" : "alert"}
            className={
              serverResult.ok
                ? "flex items-start gap-2.5 border-l-2 border-success bg-success-surface px-4 py-3 text-sm text-ink"
                : "border-l-2 border-danger bg-danger-surface px-4 py-3 text-sm text-danger"
            }
          >
            {serverResult.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            ) : null}
            <span>{serverResult.message}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-sm text-xs leading-relaxed text-ink/72">
          Private correspondence only. We never add inquiry contacts to marketing lists without
          separate explicit opt-in.
        </p>
        <Button type="submit" loading={isSubmitting} size="lg">
          {isSubmitting ? "Sending..." : "Send Inquiry"}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
