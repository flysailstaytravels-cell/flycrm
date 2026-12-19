"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Activity,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { cn } from "@/lib/utils/cn";
import type { Profile } from "@/types/database";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard, matchExact: true },
  { label: "All Leads", href: "/admin/leads", icon: Users },
  { label: "Lead Calendar", href: "/admin/calendar", icon: CalendarDays },
  { label: "Follow-ups", href: "/admin/follow-ups", icon: Clock },
  { label: "Employees", href: "/admin/employees", icon: ShieldCheck },
  { label: "Reports", href: "/admin/reports", icon: BarChart3 },
  { label: "Activity Logs", href: "/admin/activity", icon: Activity },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

const EMPLOYEE_NAV: NavItem[] = [
  { label: "My Dashboard", href: "/employee", icon: LayoutDashboard, matchExact: true },
  { label: "My Leads", href: "/employee/leads", icon: Users },
  { label: "My Calendar", href: "/employee/calendar", icon: CalendarDays },
  { label: "My Follow-ups", href: "/employee/follow-ups", icon: Clock },
  { label: "My Reports", href: "/employee/reports", icon: BarChart3 },
  { label: "My Activity", href: "/employee/activity", icon: Activity },
  { label: "Profile", href: "/employee/profile", icon: UserCircle },
];

function BrandLogo({ collapsed }: { collapsed?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      <div className="w-8 h-8 rounded-lg bg-white text-[#0c0c0e] flex items-center justify-center shrink-0 transition group-hover:scale-105">
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 2L11 13" />
          <path d="M22 2L15 22l-4-9-9-4 20-7z" />
        </svg>
      </div>
      {!collapsed ? (
        <div className="leading-tight">
          <span className="font-black text-white tracking-[-0.04em] text-base block">
            FlyCRM
          </span>
          <span className="font-mono text-[9px] tracking-[0.14em] uppercase text-neutral-400">
            Workspace
          </span>
        </div>
      ) : null}
    </Link>
  );
}

export function DashboardShell({
  profile,
  businessName,
  children,
}: {
  profile: Profile;
  businessName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const syncInFlightRef = useRef(false);
  const navItems = profile.role === "admin" ? ADMIN_NAV : EMPLOYEE_NAV;

  // Lightweight visibility-aware background Google Sheet sync (respects 60s server cooldown)
  useEffect(() => {
    let active = true;

    async function runAutoSync() {
      if (syncInFlightRef.current || document.visibilityState === "hidden") {
        return;
      }
      syncInFlightRef.current = true;
      try {
        const res = await fetch("/api/sync/auto", { method: "POST" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          synced?: boolean;
          insertedCount?: number;
          updatedCount?: number;
        };
        if (!active || !data.synced) return;

        const inserted = data.insertedCount ?? 0;
        const updated = data.updatedCount ?? 0;
        if (inserted > 0 || updated > 0) {
          if (inserted > 0) {
            toast.success(
              `${inserted} new lead${inserted === 1 ? "" : "s"} synced from Google Sheet`
            );
          }
          router.refresh();
        }
      } catch {
        // Silent background retry on next interval
      } finally {
        syncInFlightRef.current = false;
      }
    }

    const initialTimer = setTimeout(runAutoSync, 1200);
    const interval = setInterval(runAutoSync, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        runAutoSync();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      clearTimeout(initialTimer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);

  const isActive = (item: NavItem) => {
    if (item.matchExact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const renderNavLinks = (isCollapsed = false, onNavigate?: () => void) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={isCollapsed ? item.label : undefined}
            className={cn(
              "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-150",
              active
                ? "bg-white text-[#0c0c0e] shadow-xs"
                : "text-neutral-400 hover:bg-white/10 hover:text-white",
              isCollapsed && "justify-center px-2"
            )}
          >
            <Icon
              className={cn(
                "w-4 h-4 shrink-0",
                active ? "text-[#0c0c0e]" : "text-neutral-400"
              )}
            />
            {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#f5f5f7] text-[#0c0c0e]">
      {/* Dark Obsidian Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col bg-[#0c0c0e] text-white border-r border-white/10 sticky top-0 h-screen transition-all duration-200 shrink-0",
          collapsed ? "w-[74px]" : "w-64"
        )}
      >
        <div
          className={cn(
            "h-16 flex items-center border-b border-white/10 px-4",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <BrandLogo collapsed={collapsed} />
          {!collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        {collapsed ? (
          <div className="px-3 pt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : null}

        {renderNavLinks(collapsed)}

        <div className="p-3 border-t border-white/10">
          <form action={signOutAction}>
            <button
              type="submit"
              title={collapsed ? "Logout" : undefined}
              className={cn(
                "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold text-neutral-400 hover:bg-rose-500/15 hover:text-rose-300 transition cursor-pointer",
                collapsed && "justify-center px-2"
              )}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!collapsed ? <span>Logout</span> : null}
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="relative z-10 w-72 bg-[#0c0c0e] text-white h-full flex flex-col border-r border-white/10 shadow-2xl"
            >
              <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg text-neutral-400 hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNavLinks(false, () => setMobileOpen(false))}
              <div className="p-3 border-t border-white/10">
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-neutral-400 hover:bg-rose-500/15 hover:text-rose-300 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </form>
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <header className="h-16 bg-white/90 backdrop-blur-md border-b border-neutral-200/80 sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl text-neutral-700 hover:bg-neutral-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2.5">
              <span className="text-sm font-extrabold tracking-tight text-neutral-950 truncate">
                {businessName}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase tracking-wider",
                  profile.role === "admin"
                    ? "bg-[#0c0c0e] text-white"
                    : "bg-[#6b39f4]/10 text-[#6b39f4] border border-[#6b39f4]/25"
                )}
              >
                <span
                  className={cn(
                    "w-1.5 h-1.5 rounded-full",
                    profile.role === "admin" ? "bg-[#80ff2e]" : "bg-[#6b39f4]"
                  )}
                />
                {profile.role}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={profile.role === "admin" ? "/admin/settings" : "/employee/profile"}
              className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-full border border-neutral-200/80 bg-white hover:border-neutral-300 transition"
            >
              <div className="w-7 h-7 rounded-full bg-[#0c0c0e] text-white font-bold text-[11px] flex items-center justify-center">
                {profile.full_name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="hidden sm:block text-left leading-tight pr-1.5">
                <p className="text-xs font-bold text-neutral-950">
                  {profile.full_name}
                </p>
                <p className="text-[11px] text-neutral-500">{profile.email}</p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
