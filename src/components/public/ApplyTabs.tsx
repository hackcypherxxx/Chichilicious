"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import * as Tabs from "@radix-ui/react-tabs";
import { InquiryForm } from "./InquiryForm";
import { ApplicationForm } from "./ApplicationForm";

function ApplyTabsInner({ puppies }: { puppies: { id: string; name: string; status: string }[] }) {
  const sp = useSearchParams();
  const defaultTab = sp.get("tab") === "application" ? "application" : "inquiry";
  const defaultPuppyId = sp.get("puppy") || undefined;
  const defaultPuppyName = sp.get("name") || undefined;
  const defaultLitterId = sp.get("litter") || undefined;

  return (
    <Tabs.Root defaultValue={defaultTab}>
      <Tabs.List
        aria-label="Contact options"
        className="mb-8 grid grid-cols-2 gap-2 rounded-full border border-ink/12 bg-cream p-1.5"
      >
        <Tabs.Trigger
          value="inquiry"
          className="min-h-11 rounded-full px-4 text-sm font-medium text-ink transition-colors data-[state=active]:bg-ink data-[state=active]:text-cream"
        >
          Quick Inquiry
        </Tabs.Trigger>
        <Tabs.Trigger
          value="application"
          className="min-h-11 rounded-full px-4 text-sm font-medium text-ink transition-colors data-[state=active]:bg-ink data-[state=active]:text-cream"
        >
          Family Application
        </Tabs.Trigger>
      </Tabs.List>

      <Tabs.Content value="inquiry">
        <InquiryForm
          defaultPuppyId={defaultPuppyId}
          defaultPuppyName={defaultPuppyName}
          defaultLitterId={defaultLitterId}
        />
      </Tabs.Content>

      <Tabs.Content value="application">
        <ApplicationForm puppies={puppies} defaultPuppyId={defaultPuppyId} />
      </Tabs.Content>
    </Tabs.Root>
  );
}

export function ApplyTabs({
  puppies,
}: {
  puppies: { id: string; name: string; status: string }[];
}) {
  return (
    <React.Suspense fallback={<div className="skeleton-shimmer h-96 w-full rounded-2xl" />}>
      <ApplyTabsInner puppies={puppies} />
    </React.Suspense>
  );
}
