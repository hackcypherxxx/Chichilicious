import * as React from "react";
import { cn } from "@/lib/utils";

export function SkeletonBox({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton-shimmer rounded-lg", className)} />;
}

export function AdminDashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading overview dashboard" className="space-y-8">
      {/* Masthead Skeleton */}
      <div className="flex flex-col gap-4 border-b border-ink/12 pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2.5">
          <SkeletonBox className="h-3.5 w-52 rounded-full" />
          <SkeletonBox className="h-10 w-72 rounded-xl" />
        </div>
        <div className="flex flex-wrap gap-2.5">
          <SkeletonBox className="h-10 w-36 rounded-full" />
          <SkeletonBox className="h-10 w-28 rounded-full" />
          <SkeletonBox className="h-10 w-24 rounded-full" />
        </div>
      </div>

      {/* Quick AI Banner Skeleton */}
      <div className="rounded-[20px] border border-ink/10 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <SkeletonBox className="h-11 w-11 rounded-full" />
            <div className="space-y-2">
              <SkeletonBox className="h-4 w-56" />
              <SkeletonBox className="h-3 w-80 max-w-full" />
            </div>
          </div>
          <SkeletonBox className="h-10 w-40 rounded-full" />
        </div>
      </div>

      {/* 6 KPI Cards Skeleton */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="rounded-[20px] border border-ink/10 bg-white p-5 shadow-[0_8px_24px_-20px_rgba(17,17,17,0.18)]"
          >
            <div className="flex items-center justify-between">
              <SkeletonBox className="h-3 w-16 rounded-full" />
              <SkeletonBox className="h-5 w-5 rounded-full" />
            </div>
            <SkeletonBox className="mt-5 h-10 w-14 rounded-lg" />
            <SkeletonBox className="mt-3 h-2.5 w-20 rounded-full" />
          </div>
        ))}
      </div>

      {/* Charts Skeleton */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-[20px] border border-ink/10 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-ink/10 pb-4">
            <div className="space-y-2">
              <SkeletonBox className="h-3 w-36 rounded-full" />
              <SkeletonBox className="h-6 w-52" />
            </div>
            <SkeletonBox className="h-8 w-12" />
          </div>
          <SkeletonBox className="mt-6 h-56 w-full rounded-xl" />
        </div>

        <div className="rounded-[20px] border border-ink/10 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-ink/10 pb-4">
            <div className="space-y-2">
              <SkeletonBox className="h-3 w-32 rounded-full" />
              <SkeletonBox className="h-6 w-44" />
            </div>
            <SkeletonBox className="h-8 w-10" />
          </div>
          <div className="mt-6 flex h-56 items-end gap-3 px-2 pt-8">
            {[42, 68, 54, 85, 62, 92].map((h, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-2">
                <div style={{ height: `${h}%` }} className="skeleton-shimmer w-full rounded-t-lg" />
                <SkeletonBox className="h-2.5 w-8 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity Feed Skeleton */}
      <div className="rounded-[20px] border border-ink/10 bg-white p-6">
        <SkeletonBox className="h-5 w-48" />
        <div className="mt-5 space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <SkeletonBox className="h-2.5 w-2.5 rounded-full" />
                <SkeletonBox className="h-4 w-56" />
              </div>
              <SkeletonBox className="h-3 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminTableSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading records" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/12 pb-6">
        <div className="space-y-2">
          <SkeletonBox className="h-3.5 w-32 rounded-full" />
          <SkeletonBox className="h-9 w-56 rounded-xl" />
        </div>
        <SkeletonBox className="h-10 w-36 rounded-full" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SkeletonBox className="h-11 w-72 max-w-full rounded-full" />
        <div className="flex gap-2">
          <SkeletonBox className="h-9 w-20 rounded-full" />
          <SkeletonBox className="h-9 w-24 rounded-full" />
          <SkeletonBox className="h-9 w-20 rounded-full" />
        </div>
      </div>

      <div className="overflow-hidden rounded-[20px] border border-ink/10 bg-white p-5">
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 border-b border-ink/8 pb-4 last:border-b-0 last:pb-0"
            >
              <div className="flex items-center gap-3.5">
                <SkeletonBox className="h-12 w-12 rounded-xl" />
                <div className="space-y-2">
                  <SkeletonBox className="h-4 w-40" />
                  <SkeletonBox className="h-3 w-28 rounded-full" />
                </div>
              </div>
              <SkeletonBox className="hidden h-6 w-20 rounded-full sm:block" />
              <SkeletonBox className="hidden h-4 w-24 md:block" />
              <SkeletonBox className="h-8 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminEditorSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading puppy editor" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBox className="h-3 w-24 rounded-full" />
          <SkeletonBox className="h-9 w-64 rounded-xl" />
        </div>
        <SkeletonBox className="h-11 w-36 rounded-full" />
      </div>

      {/* AI Quick-Post Skeleton */}
      <div className="rounded-[20px] border border-ink/10 bg-white p-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <SkeletonBox className="h-52 rounded-xl lg:col-span-5" />
          <div className="space-y-4 lg:col-span-7">
            <SkeletonBox className="h-5 w-48" />
            <SkeletonBox className="h-24 w-full rounded-xl" />
            <div className="flex justify-end gap-3">
              <SkeletonBox className="h-10 w-32 rounded-full" />
              <SkeletonBox className="h-10 w-40 rounded-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabbed Form Skeleton */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-2 rounded-[20px] border border-ink/10 bg-white p-3 lg:col-span-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <SkeletonBox key={i} className="h-10 w-full rounded-xl" />
          ))}
        </div>
        <div className="grid gap-5 rounded-[20px] border border-ink/10 bg-white p-6 sm:grid-cols-3 lg:col-span-9">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <SkeletonBox className="h-3.5 w-24 rounded-full" />
              <SkeletonBox className="h-11 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
