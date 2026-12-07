"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { flexRender, type SortingState } from "@tanstack/react-table";
import {
  useLegacyTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import {
  LayoutGrid,
  Table as TableIcon,
  Plus,
  Copy,
  ExternalLink,
  Archive,
  ArrowUpDown,
  Search,
} from "lucide-react";
import type { PuppyCardDTO } from "@/features/puppies/service";
import { BrandMark } from "@/components/ui/BrandLogo";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { Button } from "@/components/ui/Button";
import {
  updatePuppyStatusAction,
  duplicatePuppyAction,
  archivePuppyAction,
} from "@/features/admin/actions";
import { computeAgeFromDob, formatCurrencyCents, formatShortDate, cn } from "@/lib/utils";

const VIEW_PREF_KEY = "chichilicious_admin_puppies_view";

const STATUS_PILLS = [
  { value: "all", label: "All" },
  { value: "available", label: "Available" },
  { value: "reserved", label: "Reserved" },
  { value: "placed", label: "Placed" },
  { value: "upcoming", label: "Upcoming" },
  { value: "archived", label: "Archived" },
] as const;

function subscribeViewPref(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function getClientViewPref(): "table" | "grid" {
  try {
    const saved = window.localStorage.getItem(VIEW_PREF_KEY);
    return saved === "grid" ? "grid" : "table";
  } catch {
    return "table";
  }
}

export function PuppiesManagerClient({ initialPuppies }: { initialPuppies: PuppyCardDTO[] }) {
  const router = useRouter();
  const storedPref = React.useSyncExternalStore(
    subscribeViewPref,
    getClientViewPref,
    () => "table" as const
  );
  const [overrideView, setOverrideView] = React.useState<"table" | "grid" | null>(null);
  const viewMode = overrideView ?? storedPref;
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const changeView = (mode: "table" | "grid") => {
    setOverrideView(mode);
    try {
      window.localStorage.setItem(VIEW_PREF_KEY, mode);
    } catch {
      // ignore
    }
  };

  const filteredData = React.useMemo(() => {
    return initialPuppies.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${p.name} ${p.coatColor} ${p.litterName || ""} ${p.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialPuppies, statusFilter, search]);

  const handleStatusChange = async (
    puppyId: string,
    status: "upcoming" | "available" | "reserved" | "placed" | "archived",
    isPublished?: boolean
  ) => {
    setBusyId(puppyId);
    setFeedback(null);
    const res = await updatePuppyStatusAction({ puppyId, status, isPublished });
    setBusyId(null);
    if (res.ok) {
      setFeedback("Availability updated and public site revalidated.");
      router.refresh();
    } else {
      setFeedback(res.error);
    }
  };

  const handleDuplicate = async (puppyId: string) => {
    setBusyId(puppyId);
    const res = await duplicatePuppyAction(puppyId);
    setBusyId(null);
    if (res.ok) {
      setFeedback("Puppy duplicated as draft (photos are never copied across profiles).");
      router.refresh();
    }
  };

  const handleArchive = async (puppyId: string) => {
    setBusyId(puppyId);
    const res = await archivePuppyAction(puppyId);
    setBusyId(null);
    if (res.ok) {
      setFeedback("Puppy archived and removed from public listings.");
      router.refresh();
    }
  };

  const handleBulkStatus = async (status: "available" | "reserved" | "placed") => {
    if (selectedIds.length === 0) return;
    setFeedback(null);
    for (const id of selectedIds) {
      await updatePuppyStatusAction({ puppyId: id, status });
    }
    setSelectedIds([]);
    setFeedback(`Updated ${selectedIds.length} puppies to ${status}.`);
    router.refresh();
  };

  const columns = React.useMemo<LegacyColumnDef<PuppyCardDTO, unknown>[]>(
    () => [
      {
        id: "select",
        header: () => <span className="sr-only">Select</span>,
        cell: (info) => {
          const id = info.row.original.id;
          const checked = selectedIds.includes(id);
          return (
            <input
              type="checkbox"
              aria-label={`Select ${info.row.original.name}`}
              checked={checked}
              onChange={(e) => {
                setSelectedIds((prev) =>
                  e.target.checked ? [...prev, id] : prev.filter((x) => x !== id)
                );
              }}
              className="h-4 w-4 accent-burnt-orange"
            />
          );
        },
      },
      {
        accessorKey: "name",
        header: "Companion",
        cell: (info) => {
          const p = info.row.original;
          return (
            <div className="flex items-center gap-3">
              {p.primaryPhoto?.publicId ? (
                <div className="w-9 shrink-0 overflow-hidden rounded-[4px] border border-ink/14">
                  <EditorialPhoto
                    publicId={p.primaryPhoto.publicId}
                    altText={p.primaryPhoto.altText}
                    aspectRatio="4:5"
                    width={160}
                  />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-11 w-9 shrink-0 items-center justify-center rounded-[4px] border border-ink/18 bg-cream-subtle/70"
                >
                  <BrandMark tone="monochrome" className="h-5 w-5 text-ink/55" />
                </div>
              )}
              <div>
                <Link
                  href={`/admin/puppies/${p.id}`}
                  className="font-serif text-lg font-medium text-ink hover:text-burnt-orange-text hover:underline"
                >
                  {p.name}
                </Link>
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-ink/72">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${p.isPublished ? "bg-burnt-orange" : "bg-ink/30"}`}
                  />
                  {p.isPublished ? "Published" : "Draft"}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "litterName",
        header: "Litter",
        cell: (info) => info.row.original.litterName || "—",
      },
      {
        accessorKey: "sex",
        header: "Sex",
        cell: (info) => <span className="capitalize">{info.row.original.sex}</span>,
      },
      {
        accessorKey: "dob",
        header: "Age",
        cell: (info) =>
          info.row.original.ageWeeks != null && info.row.original.ageWeeks > 0
            ? `${info.row.original.ageWeeks} wks`
            : computeAgeFromDob(info.row.original.dob),
      },
      {
        accessorKey: "coatColor",
        header: "Color & Coat",
        cell: (info) => (
          <div>
            <div>{info.row.original.coatColor}</div>
            <div className="text-xs text-ink/72">
              {info.row.original.coatType === "long" ? "Long Coat" : "Smooth Coat"}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: (info) => <StatusBadge status={info.row.original.status} />,
      },
      {
        accessorKey: "placementFeeCents",
        header: "Fee",
        cell: (info) =>
          info.row.original.feeEnabled && info.row.original.placementFeeCents !== null ? (
            <span className="font-serif text-base font-medium tabular-ledger">
              {formatCurrencyCents(info.row.original.placementFeeCents)}
            </span>
          ) : (
            <span className="text-xs text-ink/70">Hidden</span>
          ),
      },
      {
        accessorKey: "updatedAt",
        header: "Updated",
        cell: (info) => (
          <span className="text-xs text-ink/72 tabular-ledger">
            {formatShortDate(info.row.original.updatedAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: (info) => {
          const p = info.row.original;
          return (
            <div className="flex items-center gap-2">
              <Link
                href={`/admin/puppies/${p.id}`}
                className="rounded-[4px] border border-ink/22 bg-cream px-3 py-1.5 text-xs font-medium text-ink hover:border-burnt-orange"
              >
                Edit
              </Link>
              <button
                type="button"
                disabled={busyId === p.id}
                onClick={() =>
                  handleStatusChange(
                    p.id,
                    p.status === "available" ? "reserved" : "available",
                    true
                  )
                }
                className="rounded-[4px] border border-ink/14 bg-cream-elevated px-2.5 py-1.5 text-xs font-medium text-burnt-orange-text hover:bg-cream-subtle/60"
              >
                {p.status === "available" ? "Reserve" : "Available"}
              </button>
            </div>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedIds, busyId]
  );

  const table = useLegacyTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  });

  return (
    <div className="space-y-8">
      {/* Studio Page Header */}
      <div className="flex flex-col gap-5 border-b border-ink/18 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="kicker text-ink/72">Nursery Registry · {initialPuppies.length} Total</p>
          <h1 className="mt-2 font-serif text-4xl font-normal text-ink sm:text-5xl">Puppies</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Puppy list view mode"
            className="inline-flex rounded-[5px] border border-ink/18 bg-cream-elevated p-1"
          >
            <button
              type="button"
              onClick={() => changeView("table")}
              aria-pressed={viewMode === "table"}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-[4px] px-3.5 text-xs font-medium uppercase tracking-[0.12em]",
                viewMode === "table" ? "bg-ink text-cream" : "text-ink hover:bg-cream-subtle/70"
              )}
            >
              <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Table
            </button>
            <button
              type="button"
              onClick={() => changeView("grid")}
              aria-pressed={viewMode === "grid"}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-[4px] px-3.5 text-xs font-medium uppercase tracking-[0.12em]",
                viewMode === "grid" ? "bg-ink text-cream" : "text-ink hover:bg-cream-subtle/70"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Grid
            </button>
          </div>

          <Button asChild>
            <Link href="/admin/puppies/new">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Puppy
            </Link>
          </Button>
        </div>
      </div>

      {/* Filter Pills + Search Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
          {STATUS_PILLS.map((pill) => (
            <button
              key={pill.value}
              type="button"
              aria-pressed={statusFilter === pill.value}
              onClick={() => setStatusFilter(pill.value)}
              className={cn(
                "min-h-9 rounded-[4px] border px-3.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors",
                statusFilter === pill.value
                  ? "border-ink bg-ink text-cream"
                  : "border-ink/18 bg-cream-elevated text-ink hover:border-burnt-orange"
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-60 flex-1 sm:flex-none">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/60"
            />
            <label htmlFor="admin-puppy-search" className="sr-only">
              Search puppies
            </label>
            <input
              id="admin-puppy-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, color, litter..."
              className="min-h-10 w-full rounded-[5px] border border-ink/18 bg-cream-elevated pr-3.5 pl-9 text-sm text-ink"
            />
          </div>

          {selectedIds.length > 0 ? (
            <div className="flex items-center gap-2 rounded-[5px] border border-burnt-orange/40 bg-cream-elevated px-3 py-1.5 text-xs">
              <span className="font-medium text-ink">{selectedIds.length} selected:</span>
              <button
                type="button"
                onClick={() => handleBulkStatus("available")}
                className="font-semibold text-burnt-orange-text hover:underline"
              >
                Available
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => handleBulkStatus("reserved")}
                className="font-semibold text-ink hover:underline"
              >
                Reserved
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {feedback ? (
        <div
          role="status"
          className="border-l-2 border-burnt-orange bg-cream-elevated px-4 py-3 text-sm text-ink"
        >
          {feedback}
        </div>
      ) : null}

      {filteredData.length === 0 ? (
        <div className="rounded-[6px] border border-ink/15 bg-cream-elevated p-14 text-center">
          <p className="font-serif text-3xl font-normal text-ink">No companions found.</p>
          <p className="mt-2 text-sm text-ink/78">
            Create your first puppy profile to manage signed Cloudinary portraits, veterinary
            milestones, and live availability.
          </p>
          <div className="mt-6">
            <Button asChild>
              <Link href="/admin/puppies/new">Add First Puppy</Link>
            </Button>
          </div>
        </div>
      ) : viewMode === "table" ? (
        <div className="overflow-hidden rounded-[6px] border border-ink/15 bg-cream-elevated">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/14 bg-cream/80 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/72">
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((header) => (
                      <th key={header.id} className="px-3 py-3.5">
                        {header.isPlaceholder ? null : header.column.getCanSort() ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 hover:text-burnt-orange-text"
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-ink/12">
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-cream-subtle/65">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="whitespace-nowrap px-3 py-3.5 text-ink">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-ink/14 bg-cream/40 px-4 py-3 text-xs text-ink/78">
            <span className="tabular-ledger">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {Math.max(1, table.getPageCount())}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div data-testid="admin-puppies-grid" className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filteredData.map((puppy) => (
            <article
              key={puppy.id}
              className="flex flex-col overflow-hidden rounded-[6px] border border-ink/15 bg-cream-elevated"
            >
              <div className="relative">
                <EditorialPhoto
                  publicId={puppy.primaryPhoto?.publicId}
                  altText={puppy.primaryPhoto?.altText || `${puppy.name} photo`}
                  aspectRatio="4:5"
                  width={480}
                  focalX={puppy.primaryPhoto?.focalX}
                  focalY={puppy.primaryPhoto?.focalY}
                />
                <div className="absolute top-3 left-3">
                  <StatusBadge status={puppy.status} className="bg-cream/95" />
                </div>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h2 className="font-serif text-2xl font-normal text-ink">{puppy.name}</h2>
                <p className="mt-1 text-xs text-ink/72">
                  {puppy.sex === "male" ? "Male" : "Female"} · {puppy.coatColor} ·{" "}
                  {puppy.ageWeeks != null && puppy.ageWeeks > 0
                    ? `${puppy.ageWeeks} wks old`
                    : computeAgeFromDob(puppy.dob)}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-ink/14 pt-3.5 text-xs">
                  <span className="text-ink/72">
                    {puppy.isPublished ? "Published live" : "Draft (hidden)"}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === puppy.id}
                    onClick={() =>
                      handleStatusChange(
                        puppy.id,
                        puppy.status === "available" ? "reserved" : "available",
                        true
                      )
                    }
                    className="font-semibold text-burnt-orange-text underline underline-offset-4"
                  >
                    {puppy.status === "available" ? "Set Reserved" : "Set Available"}
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Button asChild size="sm">
                    <Link href={`/admin/puppies/${puppy.id}`}>Edit Profile</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/puppies/${puppy.slug}`} target="_blank">
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Public
                    </Link>
                  </Button>
                  <Button
                    variant="subtle"
                    size="sm"
                    disabled={busyId === puppy.id}
                    onClick={() => handleDuplicate(puppy.id)}
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Duplicate
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busyId === puppy.id}
                    onClick={() => handleArchive(puppy.id)}
                  >
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    Archive
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
