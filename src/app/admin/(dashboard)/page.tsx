import Link from "next/link";
import {
  Plus,
  Inbox,
  Calendar,
  Image as ImageIcon,
  AlertTriangle,
  ArrowUpRight,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { requireAdminPageSession } from "@/lib/auth/session";
import { getAdminDashboardMetrics } from "@/features/admin/service";
import { DashboardCharts } from "@/components/admin/DashboardCharts";
import {
  AdminPageReveal,
  AdminStaggerGrid,
  AdminStaggerItem,
} from "@/components/admin/AdminMotion";
import { Button } from "@/components/ui/Button";
import { formatDisplayDate, formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const user = await requireAdminPageSession();
  const metrics = await getAdminDashboardMetrics();
  const todayLabel = formatDisplayDate(new Date());

  const kpis = [
    {
      label: "Available",
      sub: "Live on site",
      value: metrics.counts.available,
      dot: "bg-success",
      href: "/admin/puppies",
    },
    {
      label: "Reserved",
      sub: "Deposit held",
      value: metrics.counts.reserved,
      dot: "bg-burnt-orange",
      href: "/admin/puppies",
    },
    {
      label: "Placed",
      sub: "In homes",
      value: metrics.counts.placed,
      dot: "bg-ink",
      href: "/admin/placements",
    },
    {
      label: "Upcoming",
      sub: "Nursery pipeline",
      value: metrics.counts.upcoming,
      dot: "bg-ink/35",
      href: "/admin/litters",
    },
    {
      label: "Inquiries",
      sub: "Unread messages",
      value: metrics.counts.newInquiries,
      dot: "bg-ink",
      href: "/admin/inquiries",
    },
    {
      label: "Pending",
      sub: "Applications",
      value: metrics.counts.pendingApplications,
      dot: "bg-burnt-orange",
      href: "/admin/inquiries",
    },
  ];

  return (
    <AdminPageReveal className="space-y-8">
      {/* Studio Masthead */}
      <div className="flex flex-col gap-5 border-b border-ink/12 pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="kicker text-ink/65">
            {todayLabel} &middot; Signed in as {user.name}
          </p>
          <h1 className="mt-2 font-sans text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
            Nursery <span className="font-serif font-normal italic">overview</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild size="sm">
            <Link href="/admin/puppies/new">
              <Plus className="h-4 w-4" aria-hidden="true" /> New Puppy
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/litters">
              <Calendar className="h-4 w-4" aria-hidden="true" /> Litters
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/media">
              <ImageIcon className="h-4 w-4" aria-hidden="true" /> Media
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/inquiries">
              <Inbox className="h-4 w-4" aria-hidden="true" /> Inquiries
            </Link>
          </Button>
        </div>
      </div>

      {/* Signature AI Quick-Post Studio Spotlight Card */}
      <section className="relative overflow-hidden rounded-[22px] border border-ink/12 bg-white p-6 shadow-[0_14px_36px_-26px_rgba(17,17,17,0.24)] sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-full w-32 bg-gradient-to-l from-burnt-orange/10 to-transparent"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-cream shadow-xs">
              <Sparkles className="h-5 w-5 text-burnt-orange" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-burnt-orange-text">
                Gemini Vision Assistant
              </p>
              <h2 className="mt-0.5 font-sans text-lg font-bold tracking-tight text-ink">
                Post a new Chihuahua puppy from one photograph
              </h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink/72">
                Drop a photo and Gemini 3.5 automatically fills coat, AKC color, markings, age in
                weeks, editorial bio, and WCAG alt text — ready to edit or approve in one click.
              </p>
            </div>
          </div>

          <Button asChild variant="ink" size="md" className="shrink-0">
            <Link href="/admin/puppies/new">
              Open AI Quick-Post
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      {metrics.counts.emailFailures > 0 ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-danger/25 bg-danger-surface px-5 py-4 text-sm text-danger"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              <strong>{metrics.counts.emailFailures} Brevo delivery warning(s)</strong> logged. All
              family inquiries remain safely stored in PostgreSQL.
            </span>
          </div>
          <Link
            href="/admin/emails"
            className="editorial-link text-xs font-semibold uppercase tracking-wider"
          >
            Inspect Email Log
          </Link>
        </div>
      ) : null}

      {/* Staggered Elevated KPI Cards */}
      <section aria-label="Nursery metrics">
        <AdminStaggerGrid className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {kpis.map((kpi) => (
            <AdminStaggerItem key={kpi.label}>
              <Link
                href={kpi.href}
                className="group flex h-full flex-col justify-between rounded-[20px] border border-ink/10 bg-white p-5 shadow-[0_10px_28px_-22px_rgba(17,17,17,0.22)] transition-all duration-240 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[0_18px_36px_-22px_rgba(17,17,17,0.28)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/75">
                    <span aria-hidden="true" className={`h-2 w-2 rounded-full ${kpi.dot}`} />
                    {kpi.label}
                  </span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-ink/35 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-burnt-orange-text"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-4 font-sans text-4xl leading-none font-bold tracking-tight text-ink tabular-ledger">
                  {kpi.value}
                </p>
                <p className="mt-2 text-[11px] text-ink/60">{kpi.sub}</p>
              </Link>
            </AdminStaggerItem>
          ))}
        </AdminStaggerGrid>
      </section>

      {/* Refined Editorial Charts */}
      <DashboardCharts
        inquiriesChart={metrics.inquiriesChart}
        placementsChart={metrics.placementsChart}
      />

      {/* Editorial Activity Timeline */}
      <section className="rounded-[22px] border border-ink/10 bg-white p-6 shadow-[0_12px_32px_-24px_rgba(17,17,17,0.2)] sm:p-7">
        <div className="flex items-baseline justify-between border-b border-ink/10 pb-4">
          <div>
            <p className="kicker text-ink/65">Audit Trail</p>
            <h2 className="mt-1 font-sans text-xl font-bold tracking-tight text-ink">
              Recent studio activity
            </h2>
          </div>
          <span className="rounded-full bg-cream px-3 py-1 text-[11px] font-medium text-ink/70">
            Immutable ledger
          </span>
        </div>

        {metrics.recentActivity.length === 0 ? (
          <p className="mt-6 text-sm text-ink/72">
            Status transitions, fee updates, publish toggles, and placement assignments will appear
            here automatically.
          </p>
        ) : (
          <ol className="relative mt-6 space-y-5 border-l border-ink/12 pl-6">
            {metrics.recentActivity.map((item) => (
              <li key={item.id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-burnt-orange"
                />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="text-sm font-semibold text-ink">{item.action}</span>
                    <span className="ml-2 rounded-full bg-cream px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink/75">
                      {item.entityType}
                    </span>
                    <span className="ml-2 text-xs text-ink/65">by {item.actorEmail}</span>
                  </div>
                  <span className="text-xs text-ink/65 tabular-ledger">
                    {formatShortDate(item.createdAt)}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </AdminPageReveal>
  );
}
