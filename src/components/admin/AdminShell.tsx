"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  LayoutDashboard,
  Layers,
  Calendar,
  Users,
  Inbox,
  Home,
  MessageSquareQuote,
  Image as ImageIcon,
  Mail,
  FileEdit,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { BrandLogo, BrandMark } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import type { AdminSessionUser } from "@/lib/auth/session";
import { APPLE_EASE, SILK_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    label: "Nursery",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/admin/puppies", label: "Puppies", icon: Layers },
      { href: "/admin/litters", label: "Litters", icon: Calendar },
      { href: "/admin/parents", label: "Parents", icon: Users },
    ],
  },
  {
    label: "Families",
    items: [
      { href: "/admin/inquiries", label: "Inquiries & Apps", icon: Inbox },
      { href: "/admin/placements", label: "Placements", icon: Home },
      { href: "/admin/testimonials", label: "Experiences", icon: MessageSquareQuote },
    ],
  },
  {
    label: "Studio",
    items: [
      { href: "/admin/media", label: "Media Library", icon: ImageIcon },
      { href: "/admin/emails", label: "Email Log", icon: Mail },
      { href: "/admin/content", label: "Site Content", icon: FileEdit },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

const FLAT_NAV = NAV_GROUPS.flatMap((g) => g.items);

const MOBILE_BOTTOM_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/puppies", label: "Puppies", icon: Layers },
  { href: "/admin/litters", label: "Litters", icon: Calendar },
  { href: "/admin/parents", label: "Parents", icon: Users },
  { href: "/admin/inquiries", label: "Apps", icon: Inbox },
];

export function AdminShell({
  user,
  children,
}: {
  user: AdminSessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [collapsed, setCollapsed] = React.useState(false);
  const [drawerOpenPath, setDrawerOpenPath] = React.useState<string | null>(null);
  const drawerOpen = drawerOpenPath === pathname;
  const toggleDrawer = () => setDrawerOpenPath((cur) => (cur === pathname ? null : pathname));

  // Route transition percentage loader (triggers on nav click, completes cleanly when pathname changes)
  const [navState, setNavState] = React.useState<{ fromPath: string; pct: number } | null>(null);
  const navTimerRef = React.useRef<number | null>(null);

  const startRouteProgress = React.useCallback(
    (targetHref: string) => {
      if (targetHref === pathname) return;
      if (navTimerRef.current) window.clearInterval(navTimerRef.current);
      setNavState({ fromPath: pathname, pct: 18 });
      navTimerRef.current = window.setInterval(() => {
        setNavState((prev) => {
          if (!prev) return null;
          if (prev.pct >= 88) return prev;
          return {
            ...prev,
            pct: Math.min(88, prev.pct + Math.max(4, Math.round((92 - prev.pct) * 0.24))),
          };
        });
      }, 140);
    },
    [pathname]
  );

  React.useEffect(() => {
    if (navTimerRef.current) {
      window.clearInterval(navTimerRef.current);
      navTimerRef.current = null;
    }
    const clearTimer = window.setTimeout(() => {
      setNavState((prev) => (prev && prev.fromPath !== pathname ? null : prev));
    }, 220);
    return () => window.clearTimeout(clearTimer);
  }, [pathname]);

  React.useEffect(() => {
    return () => {
      if (navTimerRef.current) window.clearInterval(navTimerRef.current);
    };
  }, []);

  const navProgress = navState ? (navState.fromPath === pathname ? navState.pct : 100) : null;

  const currentNavItem = React.useMemo(() => {
    return (
      FLAT_NAV.find((item) =>
        item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`)
      ) || FLAT_NAV[0]
    );
  }, [pathname]);

  const handleLogout = async () => {
    setNavState({ fromPath: pathname, pct: 35 });
    await fetch("/api/auth/logout", { method: "POST" });
    setNavState({ fromPath: "", pct: 100 });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen bg-cream text-ink">
      {/* Top Studio Route Progress Bar + Live Percentage Pill */}
      <AnimatePresence>
        {navProgress !== null ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 top-0 z-50"
          >
            <div className="h-[3px] w-full bg-ink/10">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: `${navProgress}%` }}
                transition={{ duration: 0.22, ease: APPLE_EASE }}
                className="h-full bg-burnt-orange shadow-[0_0_12px_rgba(217,84,30,0.65)]"
              />
            </div>
            <div className="fixed top-3 right-4 hidden items-center gap-2 rounded-full border border-ink/15 bg-ink px-3 py-1 text-[11px] font-semibold text-cream shadow-md sm:inline-flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-burnt-orange" />
              <span className="tabular-ledger">Loading {navProgress}%</span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Ink Black Editorial Studio Sidebar */}
      <aside
        aria-label="Admin navigation"
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col bg-ink text-cream transition-[width] duration-240 ease-out lg:flex",
          collapsed ? "w-20" : "w-68"
        )}
      >
        <div className="flex h-[74px] items-center justify-between border-b border-cream/12 px-5">
          {!collapsed ? (
            <Link
              href="/admin"
              onClick={() => startRouteProgress("/admin")}
              className="inline-flex items-center text-cream"
            >
              <BrandLogo
                businessName="Chichilicious Puppies"
                subtitle="Studio"
                variant="dark"
                size="sm"
              />
            </Link>
          ) : (
            <Link
              href="/admin"
              onClick={() => startRouteProgress("/admin")}
              aria-label="Chichilicious Studio"
              className="mx-auto inline-flex items-center justify-center text-cream"
            >
              <BrandMark surface="dark" className="h-8 w-8" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-cream/75 transition-colors hover:bg-cream/10 hover:text-cream"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3.5 py-6">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed ? (
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/55">
                  {group.label}
                </p>
              ) : null}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.exact
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => startRouteProgress(item.href)}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group relative flex min-h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors",
                        active ? "text-cream" : "text-cream/75 hover:bg-cream/8 hover:text-cream"
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId={prefersReduced ? undefined : "admin-sidebar-active"}
                          transition={{ duration: 0.28, ease: APPLE_EASE }}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-xl bg-cream/14"
                        />
                      ) : null}
                      <Icon
                        className={cn(
                          "relative z-10 h-4 w-4 shrink-0 transition-colors",
                          active ? "text-burnt-orange" : "group-hover:text-cream"
                        )}
                        aria-hidden="true"
                      />
                      {!collapsed ? (
                        <span className="relative z-10 flex-1">{item.label}</span>
                      ) : null}
                      {!collapsed && active ? (
                        <span
                          aria-hidden="true"
                          className="relative z-10 h-1.5 w-1.5 rounded-full bg-burnt-orange"
                        />
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-cream/12 p-4">
          {!collapsed ? (
            <div className="mb-3 rounded-xl border border-cream/12 bg-cream/6 px-3.5 py-2.5 text-xs">
              <p className="font-semibold text-cream">{user.name}</p>
              <p className="truncate text-cream/70">{user.email}</p>
            </div>
          ) : null}
          <div className="flex flex-col gap-1">
            <Link
              href="/"
              className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-cream/80 transition-colors hover:bg-cream/10 hover:text-cream"
            >
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed ? <span>View Public Site</span> : null}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-left text-xs font-medium text-cream/80 transition-colors hover:bg-cream/10 hover:text-cream"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed ? <span>Sign Out</span> : null}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* Desktop Crisp Sticky Studio Bar */}
        <div className="glass-cream sticky top-0 z-30 hidden h-[74px] items-center justify-between border-b border-ink/10 px-8 lg:flex lg:px-12">
          <div className="flex items-center gap-3 text-sm">
            <span className="font-sans font-bold tracking-tight text-ink">
              {currentNavItem?.label || "Overview"}
            </span>
            <span aria-hidden="true" className="text-ink/25">
              /
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-ink/75">
              <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
              Live Studio Sync
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button asChild size="sm">
              <Link
                href="/admin/puppies/new"
                onClick={() => startRouteProgress("/admin/puppies/new")}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                AI Quick-Post Puppy
              </Link>
            </Button>
          </div>
        </div>

        {/* Mobile Ink Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-ink px-4 text-cream lg:hidden">
          <Link
            href="/admin"
            onClick={() => startRouteProgress("/admin")}
            className="inline-flex items-center"
          >
            <BrandLogo
              businessName="Chichilicious Puppies"
              subtitle="Studio"
              variant="dark"
              size="sm"
            />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/puppies/new"
              onClick={() => startRouteProgress("/admin/puppies/new")}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-burnt-orange px-3 text-xs font-semibold text-ink"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Post
            </Link>
            <button
              type="button"
              onClick={toggleDrawer}
              aria-label={drawerOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-cream/25 bg-cream/10 text-cream"
            >
              {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Animated Full Drawer */}
        <AnimatePresence>
          {drawerOpen ? (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Admin mobile menu"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: 0.24, ease: SILK_EASE }}
              className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-ink p-5 text-cream lg:hidden"
            >
              <nav className="divide-y divide-cream/12 border-y border-cream/12">
                {FLAT_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = item.exact
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => startRouteProgress(item.href)}
                      className={cn(
                        "flex min-h-12 items-center gap-3.5 px-3 text-base font-medium",
                        active ? "bg-cream/12 text-cream" : "text-cream/85"
                      )}
                    >
                      <Icon
                        className={cn("h-4 w-4", active ? "text-burnt-orange" : "")}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="mt-6 flex flex-col gap-2.5">
                <Link
                  href="/"
                  className="flex min-h-11 items-center gap-2 rounded-full border border-cream/25 px-4 text-sm text-cream"
                >
                  <ExternalLink className="h-4 w-4" />
                  View Public Site
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-11 items-center gap-2 rounded-full border border-cream/25 px-4 text-sm text-cream"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out ({user.email})
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[84rem] flex-1 px-4 py-7 sm:px-8 sm:py-9 lg:px-12"
        >
          {children}
        </main>

        {/* Mobile Bottom Bar */}
        <nav
          aria-label="Mobile quick admin navigation"
          className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-ink/15 bg-cream/95 pt-1 backdrop-blur-md lg:hidden"
        >
          {MOBILE_BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => startRouteProgress(item.href)}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium",
                  active ? "text-burnt-orange-text" : "text-ink/72"
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
