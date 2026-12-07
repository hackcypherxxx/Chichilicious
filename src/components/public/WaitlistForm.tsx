"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { panelFadeVariants } from "@/lib/motion";
import { waitlistSignupSchema } from "@/lib/validation/schemas";
import { submitWaitlistSignupAction } from "@/features/inquiries/actions";
import { Button } from "@/components/ui/Button";
import type { z } from "zod";

type WaitlistValues = z.input<typeof waitlistSignupSchema>;

export function WaitlistForm({
  heading = "Receive Private Litter Announcements",
  description = "Occasional, unhurried notes when a seasonal pairing is confirmed or puppies become available. Double opt-in required; unsubscribe anytime.",
  surface = "white",
}: {
  heading?: string;
  description?: string;
  surface?: "white" | "transparent";
}) {
  const [serverResult, setServerResult] = React.useState<{ ok: boolean; message: string } | null>(
    null
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<WaitlistValues>({
    resolver: zodResolver(waitlistSignupSchema),
    defaultValues: {
      email: "",
      fullName: "",
      listType: "waitlist",
      explicitConsent: false,
      website: "",
      turnstileToken: "",
    },
  });

  const onSubmit = async (values: WaitlistValues) => {
    setServerResult(null);
    const res = await submitWaitlistSignupAction(values);
    setServerResult({ ok: res.ok, message: res.message });
    if (res.ok) reset();
  };

  return (
    <div
      className={
        surface === "white"
          ? "rounded-[6px] border border-ink/18 bg-cream-elevated p-7 sm:p-10"
          : "border-t border-ink/18 pt-8"
      }
    >
      <p className="kicker text-ink/72">Priority Waitlist · Double Opt-In</p>
      <h3 className="mt-2 font-serif text-3xl font-normal text-ink">{heading}</h3>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/78">{description}</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7 space-y-5">
        <div className="hidden" aria-hidden="true">
          <label htmlFor="wl-website">Website</label>
          <input id="wl-website" tabIndex={-1} autoComplete="off" {...register("website")} />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="wl-name" className="kicker block text-ink/72">
              Your Name
            </label>
            <input
              id="wl-name"
              type="text"
              autoComplete="name"
              {...register("fullName")}
              className="input-editorial mt-1"
              placeholder="Optional"
            />
          </div>
          <div>
            <label htmlFor="wl-email" className="kicker block text-ink/72">
              Email Address <span aria-hidden="true">*</span>
            </label>
            <input
              id="wl-email"
              type="email"
              autoComplete="email"
              required
              aria-invalid={!!errors.email}
              {...register("email")}
              className="input-editorial mt-1"
              placeholder="you@example.com"
            />
            {errors.email ? (
              <p role="alert" className="mt-1.5 text-sm text-danger">
                {errors.email.message}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              {...register("explicitConsent")}
              className="mt-1 h-4 w-4 accent-burnt-orange"
            />
            <span className="text-xs leading-relaxed text-ink/85">
              Yes, send me a double opt-in confirmation email so I may receive upcoming litter
              announcements. I can unsubscribe with one click at any time.
            </span>
          </label>
          {errors.explicitConsent ? (
            <p role="alert" className="mt-1.5 text-sm text-danger">
              {errors.explicitConsent.message}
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

        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Join Litter Waitlist"}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}
