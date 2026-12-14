"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { UserRole } from "@/types/database";

const NAV_LINKS = [
  { label: "FEATURES", href: "#features" },
  { label: "WORKFLOW", href: "#workflow" },
  { label: "PORTALS", href: "#portals" },
  { label: "FAQ", href: "#faq" },
];

const CRM_STAGES = [
  {
    name: "New Lead",
    badge: "Intake Queue",
    title: "Capture & Route Incoming Prospects",
    summary:
      "Standardized contact details with automatic duplicate checks and instant owner assignment.",
  },
  {
    name: "Contacted",
    badge: "First Touch",
    title: "Calls, Messages & Touchpoint History",
    summary:
      "Log outreach outcomes, call summaries, and initial prospect responses on one timeline.",
  },
  {
    name: "Follow-Up",
    badge: "Active Queue",
    title: "Scheduled Callbacks & Due Alerts",
    summary:
      "Set follow-up dates directly from any lead and track Overdue and Due Today queues.",
  },
  {
    name: "Qualified",
    badge: "Opportunity",
    title: "Needs, Budget & Timeline Tracking",
    summary:
      "Keep customer requirements, priorities, and next steps organized for every specialist.",
  },
  {
    name: "Proposal Sent",
    badge: "Negotiation",
    title: "Clear Handoffs & Protected Notes",
    summary:
      "Collaborate with internal notes and append-only audit logs without losing deal context.",
  },
  {
    name: "Won / Closed",
    badge: "Conversion",
    title: "Deal Closure & Team Attribution",
    summary:
      "Mark deals Won to trigger instant team attribution and live conversion reporting.",
  },
];

const WORKFLOW_MODULES = [
  {
    id: "pipeline",
    code: "01",
    label: "Lead Pipeline",
    image: "/images/workflow-studio.jpg",
    imageAlt: "Sales lead reviewing incoming CRM pipeline on a tablet",
    imagePosition: "object-[72%_18%] lg:object-[50%_18%]",
    headline: "Every prospect organized. Every deal moving forward.",
    body: "Track leads from initial enquiry to won deal in one clean view. Filter by date range, status, or owner, update stages in bulk, and open full contact timelines in a single click.",
    metrics: [
      { k: "PIPELINE", v: "Search, Filter & Sort" },
      { k: "ACTIONS", v: "Bulk Assign & Status" },
      { k: "HISTORY", v: "Full Contact Timeline" },
    ],
  },
  {
    id: "calendar",
    code: "02",
    label: "Follow-Ups",
    image: "/images/workflow-calendar.jpg",
    imageAlt: "Sales consultant planning scheduled follow-ups at an evening desk",
    imagePosition: "object-[65%_22%] lg:object-[50%_22%]",
    headline: "Never miss a callback or scheduled meeting.",
    body: "Plan calls and reminders across Month, Week, Day, and Agenda calendar views. Overdue and Due Today queues keep daily priorities front and center so warm opportunities never cool down.",
    metrics: [
      { k: "CALENDAR", v: "Month, Week & Day" },
      { k: "PRIORITIES", v: "Overdue & Due Today" },
      { k: "REMINDERS", v: "Instant Reschedule" },
    ],
  },
  {
    id: "routing",
    code: "03",
    label: "Analytics",
    image: "/images/workflow-sync.jpg",
    imageAlt: "Operations specialist reviewing CRM conversion reports",
    imagePosition: "object-[74%_22%] lg:object-[50%_22%]",
    headline: "Clear conversion insights across every teammate.",
    body: "Measure lead volume, active follow-ups, and closed-won performance in real time. Clean contact records and protected CRM notes ensure your team reporting stays reliable.",
    metrics: [
      { k: "REPORTING", v: "Win Rate & Volume" },
      { k: "RECORDS", v: "Clean & Deduplicated" },
      { k: "NOTES", v: "Private Team Context" },
    ],
  },
  {
    id: "isolation",
    code: "04",
    label: "Permissions",
    image: "/images/workflow-isolation.jpg",
    imageAlt: "Specialists working at separate focused desks in a glass studio",
    imagePosition: "object-[65%_45%] lg:object-center",
    headline: "Full visibility for leaders. Focus for reps.",
    body: "Role-based workspaces separate executive oversight from daily selling. Admins manage team capacity and audit activity, while sales reps see only their assigned pipeline and calendar.",
    metrics: [
      { k: "LEADERSHIP", v: "Team & Pipeline Control" },
      { k: "SALES DESK", v: "Assigned Leads Only" },
      { k: "ACTIVITY", v: "Complete Audit Trail" },
    ],
  },
];

const FAQS = [
  {
    q: "How do Admin and Employee portals work in FlyCRM?",
    a: "Click LOG IN at the top right and sign in with your work email. FlyCRM verifies your profile role on the server and routes Admins to /admin and Employees to /employee.",
  },
  {
    q: "What can sales specialists manage inside their CRM desk?",
    a: "Reps can update pipeline statuses, log internal call notes, schedule or reschedule follow-ups on the calendar, clear Due Today queues, and track personal conversions.",
  },
  {
    q: "How do date filters and reporting work?",
    a: "Filter records instantly by Today, Yesterday, Last 7 or 30 days, This Month, Last Month, Maximum, or Custom dates while monitoring conversion rates across your team.",
  },
  {
    q: "Can employees see unassigned leads or another teammate's pipeline?",
    a: "No. Role-based isolation ensures employee views are strictly limited to leads assigned to their own account.",
  },
];

function BrandWordmark({ darkText = false }: { darkText?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={cn(
          "w-8 h-8 rounded-lg flex items-center justify-center",
          darkText ? "bg-black text-white" : "bg-white text-black"
        )}
      >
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
      </span>
      <span
        className={cn(
          "font-black text-xl tracking-[-0.04em]",
          darkText ? "text-black" : "text-white"
        )}
      >
        FlyCRM
      </span>
    </span>
  );
}

export function HomeLanding({
  sessionRole,
}: {
  sessionRole: UserRole | null;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bubbleClosed, setBubbleClosed] = useState(false);
  const [selectedStage, setSelectedStage] = useState(CRM_STAGES[0].name);
  const [activeModule, setActiveModule] = useState("pipeline");
  const [previewRole, setPreviewRole] = useState<"admin" | "employee">("admin");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const dashboardHref = sessionRole === "admin" ? "/admin" : "/employee";
  const activeStageInfo =
    CRM_STAGES.find((stage) => stage.name === selectedStage) ?? CRM_STAGES[0];
  const currentModule =
    WORKFLOW_MODULES.find((m) => m.id === activeModule) ?? WORKFLOW_MODULES[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0c0e] text-white selection:bg-[#ea00ff] selection:text-white">
      {/* Top Marquee Announcement Bar */}
      <div className="bg-black border-b border-white/10 h-10 overflow-hidden flex items-center relative z-50">
        <motion.div
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 24, ease: "linear", repeat: Infinity }}
          className="flex items-center whitespace-nowrap shrink-0"
        >
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-6 px-4">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#80ff2e] text-black font-mono text-[11px] font-bold tracking-wider uppercase">
                CRM PIPELINE
              </span>
              <span className="font-black text-base sm:text-lg tracking-[-0.02em] uppercase text-white">
                FLYCRM SALES SUITE
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#80ff2e] text-black font-mono text-[11px] font-bold tracking-wider uppercase">
                ROLE-BASED PORTALS
              </span>
              <span className="font-black text-base sm:text-lg tracking-[-0.02em] uppercase text-white">
                ADMIN &amp; EMPLOYEE DESK
              </span>
              <span className="font-mono text-[11px] tracking-widest uppercase text-white/70">
                CALENDAR • REPORTS • AUDIT LOGS
              </span>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Hero + Overlaid Interactive Header */}
      <section className="relative min-h-[640px] sm:min-h-[680px] lg:min-h-[760px] w-full overflow-hidden flex flex-col justify-between pt-20 bg-[#141312]">
        {/* Authentic Editorial Background Photography */}
        <Image
          src="/images/hero-founder.jpg"
          alt="Founder relaxing while FlyCRM manages incoming leads"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_20%] lg:object-center"
        />
        {/* Subtle Editorial Contrast Scrim (Bottom Dark on Mobile, Left Dark on Desktop) */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/25 to-black/90 lg:bg-gradient-to-r lg:from-black/75 lg:via-black/35 lg:to-black/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent lg:from-black/65 lg:via-transparent lg:to-black/35" />

        {/* Interactive Header (absolute -> fixed with 0px layout shift on scroll) */}
        <header
          className={cn(
            "w-full z-40 transition-colors duration-200 left-0 right-0 top-0",
            scrolled
              ? "fixed bg-black/85 backdrop-blur-md border-b border-white/10"
              : "absolute"
          )}
        >
          <div className="max-w-[1380px] mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <Link href="/">
                <BrandWordmark />
              </Link>
              <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[11px] tracking-widest text-white/80 uppercase">
                EN <ChevronDown className="w-3 h-3" />
              </span>
            </div>

            <nav
              className="hidden md:flex items-center gap-8"
              aria-label="Primary navigation"
            >
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="font-mono text-[11px] font-medium tracking-[0.14em] text-white/85 hover:text-white transition"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="hidden md:flex items-center gap-6">
              {sessionRole ? (
                <Link href={dashboardHref}>
                  <motion.span
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 bg-white text-black font-mono text-[11px] font-bold tracking-[0.12em] uppercase px-6 py-3.5 rounded-full shadow-md"
                  >
                    OPEN DASHBOARD
                    <ArrowRight className="w-3.5 h-3.5" />
                  </motion.span>
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="font-mono text-[11px] font-semibold tracking-[0.14em] text-white hover:text-[#ea00ff] transition uppercase"
                  >
                    LOG IN
                  </Link>
                  <Link href="/register">
                    <motion.span
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center bg-white hover:bg-neutral-100 text-black font-mono text-[11px] font-bold tracking-[0.12em] uppercase px-6 py-3.5 rounded-full shadow-md transition"
                    >
                      GET STARTED
                    </motion.span>
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Nav Trigger */}
            <div className="flex md:hidden items-center gap-3">
              <Link
                href={sessionRole ? dashboardHref : "/login"}
                className="bg-white text-black font-mono text-[11px] font-bold tracking-wider uppercase px-4 py-2 rounded-full"
              >
                {sessionRole ? "DASHBOARD" : "LOG IN"}
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="Toggle menu"
                className="p-2 text-white cursor-pointer"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {mobileOpen ? (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="md:hidden bg-black/95 border-t border-white/10 px-5 py-4 space-y-3 overflow-hidden"
              >
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block font-mono text-xs tracking-widest text-white/85 py-1.5"
                  >
                    {item.label}
                  </a>
                ))}
                <div className="pt-2 flex gap-2">
                  <Link
                    href="/login"
                    className="flex-1 text-center py-2.5 rounded-full border border-white/25 font-mono text-xs uppercase text-white"
                  >
                    LOG IN
                  </Link>
                  <Link
                    href="/register"
                    className="flex-1 text-center py-2.5 rounded-full bg-white text-black font-mono text-xs font-bold uppercase"
                  >
                    GET STARTED
                  </Link>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </header>

        {/* Hero Main Content */}
        <div className="relative z-10 flex-1 max-w-[1380px] w-full mx-auto px-5 sm:px-8 pt-12 pb-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 items-end lg:items-center gap-8">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-7 space-y-6 lg:pb-10"
          >
            <h1 className="text-[48px] sm:text-[64px] lg:text-[78px] font-black tracking-[-0.045em] leading-[0.94] text-white">
              Close smarter,
              <br />
              not harder.
            </h1>

            <p className="text-base sm:text-lg text-white/85 max-w-md leading-relaxed font-normal">
              Assign leads to your team, manage calendar follow-ups, and close
              deals faster from one calm CRM workspace.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link href={sessionRole ? dashboardHref : "/login"}>
                <motion.span
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center justify-center bg-[#ea00ff] hover:bg-[#d500e8] text-white font-mono text-xs font-bold tracking-[0.14em] uppercase px-8 py-4 rounded-full shadow-[0_8px_30px_rgba(234,0,255,0.35)] transition"
                >
                  {sessionRole ? "OPEN DASHBOARD" : "LOG IN"}
                </motion.span>
              </Link>
              {!sessionRole ? (
                <Link href="/register">
                  <motion.span
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/25 font-mono text-xs font-semibold tracking-[0.14em] uppercase px-7 py-4 rounded-full transition"
                  >
                    CREATE PROFILE
                  </motion.span>
                </Link>
              ) : null}
            </div>
          </motion.div>

          {/* Floating Real-Time Notification Bubbles (Bottom-Right Corner) */}
          <div className="lg:col-span-5 hidden lg:flex flex-col items-start lg:items-end justify-end gap-2.5 lg:self-end lg:pb-2">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="bg-[#6b39f4] text-white rounded-2xl p-3.5 shadow-2xl w-full max-w-[270px] space-y-2.5 lg:mr-6"
            >
              <p className="text-[13px] font-medium leading-snug">
                {bubbleClosed
                  ? "🎉 Congratulations! Deal marked Won / Closed."
                  : "Hey 👋 New qualified lead assigned to your desk"}
              </p>
              <button
                type="button"
                onClick={() => setBubbleClosed((v) => !v)}
                className="w-full py-2 px-4 rounded-xl bg-white/18 hover:bg-white/25 text-white text-xs font-semibold transition cursor-pointer"
              >
                {bubbleClosed ? "Reset Deal Status" : "Mark Deal Closed"}
              </button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.32 }}
              className="bg-black/65 backdrop-blur-md text-white/95 rounded-2xl px-4 py-3 border border-white/12 w-full max-w-[270px] flex items-center gap-3 shadow-xl"
            >
              <div className="w-7 h-7 rounded-full bg-amber-300/90 text-black font-bold text-[11px] flex items-center justify-center shrink-0">
                AM
              </div>
              <p className="text-xs leading-snug text-white/90">
                Follow-up call scheduled for 3:00 PM — proposal ready for review.
              </p>
            </motion.div>
          </div>
        </div>

        {/* Scroll Arrow */}
        <div className="relative z-10 max-w-[1380px] w-full mx-auto px-5 sm:px-8 pb-5 flex items-center justify-center sm:justify-start">
          <motion.a
            href="#features"
            aria-label="Scroll to features"
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity }}
            className="hidden sm:inline-flex p-2 text-white/80 hover:text-white"
          >
            <ArrowDown className="w-4 h-4" />
          </motion.a>
        </div>
      </section>

      {/* Section 2: Clean White Editorial Split + Real Studio Team Photo */}
      <section id="features" className="bg-white text-black py-20 sm:py-28">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-6 space-y-6"
          >
            <span className="font-mono text-[11px] font-bold tracking-[0.16em] uppercase text-[#6b39f4]">
              CORE CRM WORKSPACE
            </span>
            <h2 className="text-4xl sm:text-5xl font-black tracking-[-0.04em] leading-[0.98] text-black">
              Every stage of your pipeline, neatly tracked.
            </h2>
            <p className="text-base text-neutral-600 leading-relaxed max-w-lg">
              Move prospects smoothly from first touch to closed deal. Assign
              owners, log call notes, schedule follow-ups, and track real-time
              conversion momentum across your entire sales team.
            </p>

            {/* Interactive CRM Stage Switcher */}
            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                Click a pipeline stage to preview CRM workflow:
              </p>
              <div className="flex flex-wrap gap-2">
                {CRM_STAGES.map((stage) => {
                  const active = stage.name === selectedStage;
                  return (
                    <button
                      key={stage.name}
                      type="button"
                      onClick={() => setSelectedStage(stage.name)}
                      className={cn(
                        "px-3.5 py-2 rounded-full font-mono text-[11px] font-semibold uppercase tracking-wider border transition cursor-pointer",
                        active
                          ? "bg-black text-white border-black"
                          : "bg-neutral-100 text-neutral-700 border-neutral-200 hover:bg-neutral-200"
                      )}
                    >
                      {stage.name}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStageInfo.name}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="rounded-2xl bg-[#f5f5f7] border border-neutral-200 p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#6b39f4] font-bold">
                      STAGE: {activeStageInfo.name}
                    </p>
                    <p className="text-sm font-semibold text-black mt-0.5">
                      {activeStageInfo.title}
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {activeStageInfo.summary}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-black text-white font-mono text-[10px] font-bold uppercase tracking-wider">
                      {activeStageInfo.badge}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-6 relative"
          >
            <div className="rounded-3xl overflow-hidden shadow-2xl border border-neutral-200 relative">
              <Image
                src="/images/workspace-team.jpg"
                alt="Sales team collaborating on CRM deals and scheduled follow-ups"
                width={1200}
                height={900}
                className="w-full h-[380px] sm:h-[460px] object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 bg-black/80 backdrop-blur-md text-white rounded-2xl p-4 flex items-center justify-between gap-4 border border-white/10">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#80ff2e]">
                    UNIFIED CRM WORKSPACE
                  </p>
                  <p className="text-sm font-semibold mt-0.5">
                    Leads, call notes, follow-ups, and team accountability in one place
                  </p>
                </div>
                <Link
                  href={sessionRole ? dashboardHref : "/login"}
                  className="shrink-0 bg-white text-black font-mono text-[11px] font-bold uppercase tracking-wider px-4 py-2.5 rounded-full hover:bg-neutral-100 transition"
                >
                  OPEN CRM
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Section 3: High-Contrast Dark Interactive Workflow Showcase */}
      <section
        id="workflow"
        className="bg-[#0c0c0e] text-white py-20 sm:py-28 border-t border-white/10"
      >
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-lg">
              <span className="font-mono text-[11px] font-bold tracking-[0.16em] uppercase text-[#80ff2e]">
                INSIDE THE PLATFORM
              </span>
              <h2 className="text-4xl sm:text-5xl font-black tracking-[-0.04em] leading-[0.98]">
                Built for speed, clarity, and accountability.
              </h2>
            </div>

            <div className="flex flex-wrap lg:flex-nowrap lg:justify-end gap-2 shrink-0">
              {WORKFLOW_MODULES.map((mod) => {
                const active = activeModule === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setActiveModule(mod.id)}
                    className={cn(
                      "relative px-4 py-2.5 rounded-full font-mono text-[11px] font-bold uppercase tracking-wider transition cursor-pointer",
                      active
                        ? "text-black"
                        : "text-white/75 hover:text-white border border-white/15"
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId="darkModulePill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-white"
                      />
                    ) : null}
                    <span className="relative z-10">
                      {mod.code} · {mod.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentModule.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="relative rounded-3xl overflow-hidden border border-white/10 min-h-[420px] sm:min-h-[460px] flex items-end lg:items-center bg-[#121215]"
            >
              <Image
                src={currentModule.image}
                alt={currentModule.imageAlt}
                fill
                sizes="(max-width: 1380px) 100vw, 1380px"
                className={cn("object-cover", currentModule.imagePosition)}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/20" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25" />

              <div className="relative z-10 w-full p-7 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
                <div className="lg:col-span-6 space-y-4">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#80ff2e] text-black font-mono text-[10px] font-bold tracking-widest uppercase">
                    MODULE {currentModule.code}
                  </span>
                  <h3 className="text-3xl sm:text-4xl font-black tracking-[-0.03em] leading-[1.02] text-white">
                    {currentModule.headline}
                  </h3>
                  <p className="hidden sm:block text-sm sm:text-base text-white/80 leading-relaxed max-w-lg">
                    {currentModule.body}
                  </p>
                </div>

                <div className="lg:col-span-6 flex flex-col items-start lg:items-end justify-end gap-2.5">
                  {currentModule.metrics.map((m, idx) => (
                    <div
                      key={m.k}
                      className={cn(
                        "rounded-2xl px-4 py-3 border backdrop-blur-md flex items-center justify-between gap-6 w-full max-w-[300px] shadow-xl",
                        idx === 0
                          ? "bg-[#6b39f4]/90 border-white/20 text-white"
                          : "bg-black/65 border-white/15 text-white"
                      )}
                    >
                      <span className="font-mono text-[10px] tracking-widest text-white/75 uppercase">
                        {m.k}
                      </span>
                      <span className="text-xs font-bold text-white">{m.v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Section 4: Featured Editorial Portal Banner + Role Cards */}
      <section id="portals" className="bg-[#f5f5f7] text-black py-20 sm:py-24">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="font-mono text-[11px] font-bold tracking-[0.16em] uppercase text-[#6b39f4]">
                ROLE-BASED PORTALS
              </span>
              <h2 className="text-3xl sm:text-4xl font-black tracking-[-0.04em] mt-2">
                Two focused desks. One source of truth.
              </h2>
            </div>

            <div className="inline-flex bg-white p-1 rounded-full border border-neutral-200">
              {(["admin", "employee"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setPreviewRole(r)}
                  className={cn(
                    "px-4 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase tracking-wider transition cursor-pointer",
                    previewRole === r
                      ? "bg-black text-white"
                      : "text-neutral-600 hover:text-black"
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Full-Bleed Featured Editorial Portal Image (changes per selected portal) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={previewRole}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="relative rounded-3xl overflow-hidden min-h-[420px] sm:min-h-[490px] border border-neutral-200 shadow-xl flex items-center bg-[#121215]"
            >
              <Image
                src={
                  previewRole === "admin"
                    ? "/images/portal-admin.jpg"
                    : "/images/portal-desk.jpg"
                }
                alt={
                  previewRole === "admin"
                    ? "Operations director overseeing the Admin Command Center"
                    : "Sales specialist talking with a lead on a wireless headset"
                }
                fill
                sizes="(max-width: 1380px) 100vw, 1380px"
                className={cn(
                  "object-cover",
                  previewRole === "admin"
                    ? "object-[68%_14%] lg:object-[50%_14%]"
                    : "object-[60%_20%] lg:object-[50%_20%]"
                )}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-transparent" />

              <div className="relative z-10 p-7 sm:p-12 max-w-xl text-white space-y-5">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#80ff2e] text-black font-mono text-[10px] font-bold tracking-widest uppercase">
                  {previewRole === "admin" ? "ADMIN COMMAND CENTER" : "EMPLOYEE SALES DESK"}
                </span>
                <h3 className="text-3xl sm:text-4xl font-black tracking-[-0.03em] leading-[1.0]">
                  {previewRole === "admin"
                    ? "See every pipeline, agent, and conversion rate."
                    : "Focus only on the leads assigned to you."}
                </h3>
                <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                  {previewRole === "admin"
                    ? "Assign leads in bulk, track team conversion metrics, and audit activity logs in seconds."
                    : "Log internal CRM notes, manage daily callback queues, and celebrate every Won deal."}
                </p>
                <Link
                  href={sessionRole ? dashboardHref : "/login"}
                  className="inline-flex items-center gap-2 bg-[#ea00ff] hover:bg-[#d500e8] text-white font-mono text-xs font-bold uppercase tracking-wider px-7 py-3.5 rounded-full shadow-lg transition"
                >
                  {previewRole === "admin" ? "ADMIN LOGIN" : "EMPLOYEE LOGIN"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div
              className={cn(
                "rounded-3xl p-8 transition border",
                previewRole === "admin"
                  ? "bg-black text-white border-black shadow-2xl"
                  : "bg-white text-black border-neutral-200"
              )}
            >
              <span
                className={cn(
                  "font-mono text-[11px] font-bold tracking-widest uppercase",
                  previewRole === "admin" ? "text-[#80ff2e]" : "text-[#6b39f4]"
                )}
              >
                /ADMIN
              </span>
              <h3 className="text-2xl font-black tracking-[-0.03em] mt-2">
                Admin Command Center
              </h3>
              <ul className="mt-5 space-y-2.5 text-sm opacity-90">
                {[
                  "Filter pipeline stages & bulk assign leads",
                  "Monitor conversion performance & export CSVs",
                  "Team conversion reports & global activity logs",
                  "Manage employee accounts & pipeline statuses",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#80ff2e] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <Link
                  href={sessionRole === "admin" ? "/admin" : "/login"}
                  className={cn(
                    "inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider px-6 py-3.5 rounded-full transition",
                    previewRole === "admin"
                      ? "bg-[#ea00ff] text-white hover:bg-[#d500e8]"
                      : "bg-black text-white hover:bg-neutral-800"
                  )}
                >
                  ADMIN LOGIN
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div
              className={cn(
                "rounded-3xl p-8 transition border",
                previewRole === "employee"
                  ? "bg-black text-white border-black shadow-2xl"
                  : "bg-white text-black border-neutral-200"
              )}
            >
              <span
                className={cn(
                  "font-mono text-[11px] font-bold tracking-widest uppercase",
                  previewRole === "employee" ? "text-[#80ff2e]" : "text-[#6b39f4]"
                )}
              >
                /EMPLOYEE
              </span>
              <h3 className="text-2xl font-black tracking-[-0.03em] mt-2">
                Employee Sales Desk
              </h3>
              <ul className="mt-5 space-y-2.5 text-sm opacity-90">
                {[
                  "Scoped strictly to your assigned leads",
                  "Schedule, reschedule & complete follow-ups",
                  "Personal Month / Week / Day calendar & queues",
                  "Won / Closed confetti celebration on deal close",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#80ff2e] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <Link
                  href={sessionRole === "employee" ? "/employee" : "/login"}
                  className={cn(
                    "inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider px-6 py-3.5 rounded-full transition",
                    previewRole === "employee"
                      ? "bg-[#ea00ff] text-white hover:bg-[#d500e8]"
                      : "bg-black text-white hover:bg-neutral-800"
                  )}
                >
                  EMPLOYEE LOGIN
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Minimalist FAQ */}
      <section id="faq" className="bg-white text-black py-20 border-t border-neutral-200">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 space-y-8">
          <div className="text-center space-y-2">
            <span className="font-mono text-[11px] font-bold tracking-[0.16em] uppercase text-[#6b39f4]">
              QUESTIONS
            </span>
            <h2 className="text-3xl font-black tracking-[-0.03em]">
              Everything you need to know
            </h2>
          </div>

          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left font-bold text-base text-black cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0" />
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
                        <p className="pb-5 text-sm text-neutral-600 leading-relaxed">
                          {faq.a}
                        </p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bold Minimalist Interactive Footer */}
      <footer className="bg-black text-white border-t border-white/10">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-3">
            <BrandWordmark />
            <p className="text-xs text-white/55 leading-relaxed max-w-xs">
              Modern Customer Relationship Management (CRM) platform built for
              fast lead assignment, scheduled follow-ups, and conversion
              tracking.
            </p>
          </div>

          <div className="space-y-3">
            <p className="font-mono text-[11px] font-bold tracking-[0.14em] uppercase text-white/50">
              NAVIGATION
            </p>
            <ul className="space-y-2 font-mono text-xs">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-white/80 hover:text-[#ea00ff] transition"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <p className="font-mono text-[11px] font-bold tracking-[0.14em] uppercase text-white/50">
              PORTAL ACCESS
            </p>
            <ul className="space-y-2 font-mono text-xs">
              <li>
                <Link
                  href="/login"
                  className="text-white/80 hover:text-[#ea00ff] transition"
                >
                  LOG IN
                </Link>
              </li>
              <li>
                <Link
                  href="/register"
                  className="text-white/80 hover:text-[#ea00ff] transition"
                >
                  REGISTER PROFILE
                </Link>
              </li>
              <li>
                <Link
                  href="/forgot-password"
                  className="text-white/80 hover:text-[#ea00ff] transition"
                >
                  FORGOT PASSWORD
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col justify-between items-start lg:items-end gap-4">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 font-mono text-[11px] font-bold uppercase tracking-wider text-white transition cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              BACK TO TOP
            </motion.button>
            <p className="font-mono text-[11px] text-white/45">
              © {new Date().getFullYear()} FLYCRM
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
