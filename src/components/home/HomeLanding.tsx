"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  Activity,
  ArrowRight,
  ArrowUp,
  Award,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileSpreadsheet,
  Lock,
  LogIn,
  Menu,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { cn } from "@/lib/utils/cn";
import type { UserRole } from "@/types/database";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Workspace", href: "#workspace" },
  { label: "Role Portals", href: "#portals" },
  { label: "FAQ", href: "#faq" },
];

const WORKSPACE_TABS = [
  {
    id: "pipeline",
    label: "Lead Pipeline",
    icon: Users,
    title: "Capture, assign, and close leads without spreadsheet chaos",
    description:
      "Search across all leads by name, phone, email, or tab source. Filter by Today, Yesterday, Last 7/30 days, This/Last Month, or Custom dates and open every lead's full history in one click.",
    highlights: [
      "Instant slide-over lead drawer + full lead workspace",
      "Bulk assignment and bulk status updates for Admins",
      "Celebratory Won / Closed confirmation after verified save",
    ],
  },
  {
    id: "calendar",
    label: "Follow-ups & Calendar",
    icon: CalendarDays,
    title: "Never miss a scheduled callback or client meeting",
    description:
      "Switch seamlessly between Month, Week, Day, and Agenda calendar views alongside dedicated Overdue, Due Today, Due Tomorrow, and Next 7 Days queues.",
    highlights: [
      "Color-coded due, overdue, completed, and cancelled events",
      "One-click completion outcomes and rescheduling",
      "Automatic next_follow_up_at sync on every lead",
    ],
  },
  {
    id: "sheets",
    label: "Multi-Tab Sync",
    icon: FileSpreadsheet,
    title: "Sync every Google Sheet worksheet tab safely",
    description:
      "Import leads across all published destination tabs (e.g. Bali, Vietnam, New Zealand, Dubai) idempotently without overwriting CRM statuses, assignments, or notes.",
    highlights: [
      "Deduplicates on external_id and normalized phone + source",
      "Preserves original created_time from your Google Sheet",
      "Developer-controlled backend & cron synchronization",
    ],
  },
  {
    id: "security",
    label: "Role Isolation",
    icon: ShieldCheck,
    title: "Separate Admin and Employee experiences by design",
    description:
      "Admins control team assignments, reports, and global activity feeds. Employees see strictly their own assigned leads, calendar, follow-ups, and personal metrics.",
    highlights: [
      "Server-verified role checks on every page and server action",
      "Append-only activity logs for full accountability",
      "Instant employee account deactivation and reactivation",
    ],
  },
];

const FAQS = [
  {
    q: "How do Admin and Employee logins work?",
    a: "Both Admins and Employees sign in from the same Login portal and are automatically routed to their dedicated dashboard (/admin or /employee) based on their verified server profile.",
  },
  {
    q: "Does Google Sheets sync overwrite lead statuses or follow-ups?",
    a: "No. Routine sync updates only source lead attributes and raw sheet metadata while preserving all CRM-managed fields including status, assigned employee, follow-ups, and internal notes.",
  },
  {
    q: "Can employees view unassigned leads or other teammates' leads?",
    a: "No. Employee queries are strictly scoped to leads assigned to their own authenticated account, and all assignment/deletion actions are restricted to Admins.",
  },
  {
    q: "How are follow-up notifications and overdue leads highlighted?",
    a: "Pending follow-ups with timestamps earlier than the current time are automatically flagged in the Overdue queue, dashboard KPI cards, and amber calendar badges.",
  },
];

export function HomeLanding({
  sessionRole,
}: {
  sessionRole: UserRole | null;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewRole, setPreviewRole] = useState<"admin" | "employee">("admin");
  const [activeTab, setActiveTab] = useState<string>("pipeline");
  const [demoClosed, setDemoClosed] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  const dashboardHref = sessionRole === "admin" ? "/admin" : "/employee";
  const currentTab =
    WORKSPACE_TABS.find((t) => t.id === activeTab) ?? WORKSPACE_TABS[0];

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7fb] text-slate-900">
      {/* Interactive Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <motion.div
              whileHover={{ rotate: -8, scale: 1.05 }}
              transition={{ type: "spring", stiffness: 350, damping: 20 }}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 text-white flex items-center justify-center shadow-sm"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 2L11 13" />
                <path d="M22 2L15 22l-4-9-9-4 20-7z" />
              </svg>
            </motion.div>
            <div className="leading-tight">
              <span className="font-bold text-slate-900 tracking-tight text-base block">
                FlyCRM
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                Lead Workspace
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Header Actions */}
          <div className="hidden md:flex items-center gap-2.5">
            {sessionRole ? (
              <Link href={dashboardHref}>
                <Button size="md">
                  Open {sessionRole === "admin" ? "Admin" : "Employee"} Dashboard
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/register">
                  <Button variant="ghost" size="md">
                    Register
                  </Button>
                </Link>
                <Link href="/login">
                  <Button size="md">
                    <LogIn className="w-4 h-4" />
                    Login
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <Link href={sessionRole ? dashboardHref : "/login"}>
              <Button size="sm">
                <LogIn className="w-3.5 h-3.5" />
                {sessionRole ? "Dashboard" : "Login"}
              </Button>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Scroll Progress Indicator */}
        <motion.div
          style={{ scaleX, transformOrigin: "0%" }}
          className="h-[2.5px] bg-gradient-to-r from-indigo-600 via-blue-500 to-emerald-500"
        />

        {/* Mobile Dropdown Navigation */}
        <AnimatePresence>
          {mobileMenuOpen ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-slate-100 bg-white overflow-hidden"
            >
              <div className="px-4 py-3 space-y-1">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {item.label}
                  </a>
                ))}
                <div className="pt-2 flex gap-2">
                  <Link href="/login" className="flex-1">
                    <Button className="w-full" size="sm">
                      Login
                    </Button>
                  </Link>
                  <Link href="/register" className="flex-1">
                    <Button variant="outline" className="w-full" size="sm">
                      Register
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#f6f7fb] to-[#f6f7fb] pt-14 pb-20 sm:pt-20 sm:pb-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Role-Based Lead &amp; Follow-up CRM
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Turn incoming leads into{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">
                  closed deals
                </span>{" "}
                faster.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                FlyCRM unifies multi-tab Google Sheets leads, smart employee
                assignments, calendar follow-ups, and real-time conversion reports in a
                fast, friendly workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href={sessionRole ? dashboardHref : "/login"}>
                  <Button size="lg" className="px-6 shadow-sm">
                    <LogIn className="w-4 h-4" />
                    {sessionRole ? "Open Workspace" : "Login to FlyCRM"}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                {!sessionRole ? (
                  <Link href="/register">
                    <Button variant="outline" size="lg">
                      Create Profile
                    </Button>
                  </Link>
                ) : null}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-6 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Admin &amp; Employee Portals
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Multi-Tab Sheet Sync
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Calendar &amp; Activity Logs
                </span>
              </div>
            </motion.div>

            {/* Interactive Live Preview Card */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <Card className="p-5 sm:p-6 shadow-xl border-slate-200/90 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Interactive Preview
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {previewRole === "admin"
                        ? "Admin Pipeline Overview"
                        : "Employee Personal Desk"}
                    </p>
                  </div>

                  {/* Role Toggle Pills */}
                  <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                    {(["admin", "employee"] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setPreviewRole(r)}
                        className={cn(
                          "px-3 py-1 rounded-lg text-xs font-semibold capitalize transition cursor-pointer",
                          previewRole === r
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        )}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={previewRole}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="pt-4 space-y-4"
                  >
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                        <p className="text-[11px] text-slate-500">
                          {previewRole === "admin" ? "Total Leads" : "My Leads"}
                        </p>
                        <p className="text-xl font-bold text-slate-900 mt-0.5">
                          {previewRole === "admin" ? "554" : "42"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/70 p-3">
                        <p className="text-[11px] text-indigo-700">Due Today</p>
                        <p className="text-xl font-bold text-indigo-900 mt-0.5">
                          {previewRole === "admin" ? "18" : "5"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3">
                        <p className="text-[11px] text-emerald-700">Conversion</p>
                        <p className="text-xl font-bold text-emerald-900 mt-0.5">
                          {previewRole === "admin" ? "24.8%" : "28.6%"}
                        </p>
                      </div>
                    </div>

                    {/* Interactive Demo Lead Row */}
                    <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-white">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                            SR
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              Sandhya Rojar
                            </p>
                            <p className="text-xs text-slate-500">
                              BALI • Sydney • 3–4 Travellers
                            </p>
                          </div>
                        </div>
                        <span
                          className={cn(
                            "px-2.5 py-1 rounded-full text-xs font-semibold border transition",
                            demoClosed
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          )}
                        >
                          {demoClosed ? "Won / Closed" : "Follow-up Required"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-indigo-500" />
                          {demoClosed
                            ? "Congratulations! Lead closed."
                            : "Next call scheduled today at 4:30 PM"}
                        </span>
                        <Button
                          size="sm"
                          variant={demoClosed ? "outline" : "success"}
                          onClick={() => setDemoClosed((v) => !v)}
                        >
                          <Award className="w-3.5 h-3.5" />
                          {demoClosed ? "Reopen Demo" : "Close Deal"}
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </Card>
            </motion.div>
          </div>
        </section>

        {/* Feature Grid */}
        <section id="features" className="py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Built for high-velocity sales &amp; travel teams
              </h2>
              <p className="text-sm sm:text-base text-slate-500">
                Every workflow from lead capture to final closure is structured,
                auditable, and fast.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  icon: Users,
                  title: "Smart Lead Workspace",
                  desc: "Filter by date range, worksheet source, status, and assignee with instant slide-over details.",
                  color: "bg-indigo-50 text-indigo-600",
                },
                {
                  icon: CalendarDays,
                  title: "FullCalendar Follow-ups",
                  desc: "Month, week, day, and agenda views highlighting due, overdue, and completed callbacks.",
                  color: "bg-sky-50 text-sky-600",
                },
                {
                  icon: FileSpreadsheet,
                  title: "Multi-Tab Google Sync",
                  desc: "Imports every worksheet tab idempotently with original lead timestamps and full enquiry fields.",
                  color: "bg-emerald-50 text-emerald-600",
                },
                {
                  icon: BarChart3,
                  title: "Live Pipeline Analytics",
                  desc: "Track conversion rates, follow-up completion, source volume, and employee velocity.",
                  color: "bg-violet-50 text-violet-600",
                },
                {
                  icon: Activity,
                  title: "Append-Only Audit Trail",
                  desc: "Every status transition, assignment, note, and follow-up update is logged with actor & timestamp.",
                  color: "bg-amber-50 text-amber-600",
                },
                {
                  icon: Lock,
                  title: "Strict Role Isolation",
                  desc: "Employees view only their assigned leads; Admins oversee the full team and CRM configuration.",
                  color: "bg-rose-50 text-rose-600",
                },
              ].map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <motion.div
                    key={feat.title}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.25, delay: idx * 0.04 }}
                    whileHover={{ y: -3 }}
                  >
                    <Card className="p-6 h-full space-y-3">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center",
                          feat.color
                        )}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {feat.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {feat.desc}
                      </p>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interactive Workspace Tabs */}
        <section id="workspace" className="py-16 bg-white border-y border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Explore the FlyCRM workflow
              </h2>
              <p className="text-sm text-slate-500">
                Click any module below to see how teams manage leads end-to-end.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {WORKSPACE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "relative inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer",
                      active
                        ? "text-white"
                        : "text-slate-600 hover:text-slate-900 bg-slate-100/80"
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId="workspaceTabPill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-indigo-600 shadow-xs"
                      />
                    ) : null}
                    <Icon className="w-4 h-4 relative z-10" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentTab.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="p-6 sm:p-8 bg-[#f6f7fb]/60 border-slate-200/80 max-w-4xl mx-auto">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div className="space-y-3">
                      <h3 className="text-xl font-bold text-slate-900">
                        {currentTab.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {currentTab.description}
                      </p>
                      <div className="pt-2">
                        <Link href={sessionRole ? dashboardHref : "/login"}>
                          <Button size="sm">
                            {sessionRole ? "Open Dashboard" : "Try in FlyCRM"}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                    <ul className="space-y-2.5 bg-white p-5 rounded-2xl border border-slate-200/80">
                      {currentTab.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-slate-700"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Card>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* Role Portals Section */}
        <section id="portals" className="py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.15 }}>
              <Card className="p-7 h-full flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Admin Portal</h3>
                  <p className="text-sm text-slate-600">
                    Full visibility across all destination worksheets, lead
                    assignments, team performance reports, global activity logs, and
                    status configuration.
                  </p>
                </div>
                <Link href={sessionRole === "admin" ? "/admin" : "/login"}>
                  <Button className="w-full sm:w-auto">
                    <LogIn className="w-4 h-4" />
                    Admin Login
                  </Button>
                </Link>
              </Card>
            </motion.div>

            <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.15 }}>
              <Card className="p-7 h-full flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">
                    Employee Portal
                  </h3>
                  <p className="text-sm text-slate-600">
                    Focused personal workspace showing only assigned leads, daily
                    follow-up queues, personal calendar events, CRM call notes, and
                    conversion metrics.
                  </p>
                </div>
                <Link href={sessionRole === "employee" ? "/employee" : "/login"}>
                  <Button variant="outline" className="w-full sm:w-auto">
                    <LogIn className="w-4 h-4" />
                    Employee Login
                  </Button>
                </Link>
              </Card>
            </motion.div>
          </div>
        </section>

        {/* Interactive FAQ */}
        <section id="faq" className="py-16 bg-white border-t border-slate-200/80">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
            <h2 className="text-2xl font-bold text-slate-900 text-center">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <Card key={faq.q} className="overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-sm text-slate-900 hover:bg-slate-50/70 transition cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.18 }}
                      >
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden"
                        >
                          <p className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                            {faq.a}
                          </p>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Interactive Footer */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-white">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-500 flex items-center justify-center">
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 2L11 13" />
                  <path d="M22 2L15 22l-4-9-9-4 20-7z" />
                </svg>
              </div>
              <span className="font-bold text-base">FlyCRM</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Modern Lead Management CRM with role-based workspaces, follow-up
              calendars, and multi-tab Google Sheets sync.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-white">
              Navigation
            </p>
            <ul className="space-y-2 text-xs">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="hover:text-white transition">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-white">
              Account Access
            </p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/login" className="hover:text-white transition">
                  Sign in to Portal
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-white transition">
                  Create Profile
                </Link>
              </li>
              <li>
                <Link href="/forgot-password" className="hover:text-white transition">
                  Reset Password
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col justify-between items-start lg:items-end gap-4">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white border border-slate-700 transition cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              Back to top
            </motion.button>
            <p className="text-xs text-slate-500">
              © {new Date().getFullYear()} FlyCRM. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
