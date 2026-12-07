"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";

function WaitlistStatusBannerInner() {
  const sp = useSearchParams();
  const confirmed = sp.get("confirmed") === "1";
  const unsubscribed = sp.get("unsubscribed") === "1";

  if (!confirmed && !unsubscribed) return null;

  return (
    <>
      {confirmed ? (
        <div
          role="status"
          className="mb-10 rounded-xl border-l-2 border-success bg-success-surface px-5 py-4 text-sm text-ink"
        >
          Your waitlist email subscription is confirmed. We will notify you first when upcoming
          litters arrive.
        </div>
      ) : null}
      {unsubscribed ? (
        <div
          role="status"
          className="mb-10 rounded-xl border-l-2 border-ink/25 bg-cream-elevated px-5 py-4 text-sm text-ink"
        >
          You have been unsubscribed from upcoming litter announcements.
        </div>
      ) : null}
    </>
  );
}

export function WaitlistStatusBanner() {
  return (
    <React.Suspense fallback={null}>
      <WaitlistStatusBannerInner />
    </React.Suspense>
  );
}
