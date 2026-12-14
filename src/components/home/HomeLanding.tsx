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

const WORKSHEET_TABS = [
  {
    name: "BALI",
    leads: 69,
    sample: "Sandhya Rojar • Sydney • 3–4 Travellers",
    campaign: "FlySailStay Travels - Bali Holiday Leads",
  },
  {
    name: "New Zealand",
    leads: 6,
    sample: "Melbourne Enquiry • Within 45 Days",
    campaign: "NZ Scenic Holiday Leads",
  },
  {
    name: "VIETNAM",
    leads: 50,
    sample: "Australia Form • Couple & Family Tours",
    campaign: "Vietnam Discovery Leads",
  },
  {
    name: "FIJI",
    leads: 58,
    sample: "Island Resort Enquiry • Direct Meta Lead",
    campaign: "Fiji Holiday Leads",
  },
  {
    name: "DUBAI INDIA",
    leads: 158,
    sample: "Luxury & Family Packages • Agent Routed",
    campaign: "Dubai India Prospecting",
  },
  {
    name: "THAILAND INDIA",
    leads: 135,
    sample: "Phuket & Bangkok • Custom Itinerary",
    campaign: "Thailand India Prospecting",
  },
  {
    name: "BALI - India",
    leads: 37,
    sample: "Honeymoon & Group Departures",
    campaign: "Bali India Lead Form",
  },
  {
    name: "Singapore India",
    leads: 41,
    sample: "City + Sentosa Family Packages",
    campaign: "Singapore India Lead Form",
  },
];

const WORKFLOW_MODULES = [
  {
    id: "pipeline",
    code: "01",
    label: "Lead Pipeline",
    headline: "Zero spreadsheet clutter. Just leads ready to close.",
    body: "Search across 500+ leads in milliseconds. Filter by Today, Yesterday, Last 7/30 days, This/Last Month, Maximum, or Custom dates — and open full Google Sheet enquiry details in a single slide-over drawer.",
    metrics: [
      { k: "FILTER MODES", v: "8 Date Presets" },
      { k: "BULK ACTIONS", v: "Assign & Status" },
      { k: "CLOSURE UX", v: "Won Celebration" },
    ],
  },
  {
    id: "calendar",
    code: "02",
    label: "Follow-up Calendar",
    headline: "Every callback, meeting, and overdue alert in one place.",
    body: "Switch between Month, Week, Day, and Agenda views with FullCalendar. Overdue items surface automatically so no hot prospect goes cold.",
    metrics: [
      { k: "VIEWS", v: "Month / Week / Day" },
      { k: "QUEUES", v: "Overdue & Due Today" },
      { k: "AUDIT", v: "Next Follow-up Auto-Sync" },
    ],
  },
  {
    id: "sync",
    code: "03",
    label: "Multi-Tab Sync",
    headline: "8 destination tabs synced idempotently in seconds.",
    body: "FlyCRM reads all published worksheet tabs, preserves original lead created_time from your sheet, strips Meta phone prefixes, and never overwrites CRM statuses or notes.",
    metrics: [
      { k: "DEDUPLICATION", v: "ID + Phone + Tab" },
      { k: "SAFETY", v: "CRM Fields Protected" },
      { k: "CONTROL", v: "Admin + Backend Sync" },
    ],
  },
  {
    id: "isolation",
    code: "04",
    label: "Role Isolation",
    headline: "Admins see the whole floor. Employees see their desk.",
    body: "Server-verified role permissions keep employee dashboards strictly scoped to their own assigned leads, calendar events, reports, and personal activity history.",
    metrics: [
      { k: "ADMIN PORTAL", v: "/admin" },
      { k: "EMPLOYEE DESK", v: "/employee" },
      { k: "AUDIT LOGS", v: "Append-Only Trail" },
    ],
  },
];

const FAQS = [
  {
    q: "How do Admin and Employee logins work?",
    a: "Click LOG IN at the top right and sign in with your work email. FlyCRM verifies your profile role on the server and routes Admins to /admin and Employees to /employee.",
  },
  {
    q: "Will syncing Google Sheets overwrite lead statuses or employee notes?",
    a: "Never. Sync updates source columns and preserves every CRM-managed field — status, assigned employee, follow-ups, and internal notes.",
  },
  {
    q: "Are lead dates taken from the Google Sheet or sync time?",
    a: "FlyCRM reads the original created_time from each worksheet row so date filters (Today, Last 7 days, Last month, Custom) always reflect when the lead actually arrived.",
  },
  {
    q: "Can employees see unassigned leads or another teammate's pipeline?",
    a: "No. Employee views are strictly limited to leads assigned to their own account.",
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
  const [selectedTab, setSelectedTab] = useState(WORKSHEET_TABS[0].name);
  const [activeModule, setActiveModule] = useState("pipeline");
  const [previewRole, setPreviewRole] = useState<"admin" | "employee">("admin");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const dashboardHref = sessionRole === "admin" ? "/admin" : "/employee";
  const activeTabInfo =
    WORKSHEET_TABS.find((t) => t.name === selectedTab) ?? WORKSHEET_TABS[0];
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
                LIVE SYNC
              </span>
              <span className="font-black text-base sm:text-lg tracking-[-0.02em] uppercase text-white">
                FLYSAILSTAYS CRM 2.0
              </span>
              <span className="font-mono text-[11px] tracking-widest uppercase text-white/70">
                8 WORKSHEET TABS • 554 LEADS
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
      <section className="relative min-h-[680px] lg:min-h-[760px] w-full overflow-hidden flex flex-col justify-between bg-[#141312]">
        {/* Authentic Editorial Background Photography */}
        <Image
          src="/images/hero-founder.jpg"
          alt="Founder relaxing while FlyCRM manages incoming leads"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        {/* Subtle Editorial Contrast Scrim (Darker Left for Crisp White Display Type) */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-black/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/35" />

        {/* Interactive Header */}
        <header
          className={cn(
            "w-full z-40 transition-all duration-200",
            scrolled
              ? "fixed top-0 left-0 right-0 bg-black/80 backdrop-blur-md border-b border-white/10"
              : "relative"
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
        <div className="relative z-10 max-w-[1380px] w-full mx-auto px-5 sm:px-8 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 items-end gap-10">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-6 space-y-6"
          >
            <h1 className="text-[48px] sm:text-[64px] lg:text-[78px] font-black tracking-[-0.045em] leading-[0.94] text-white">
              Close smarter,
              <br />
              not harder.
            </h1>

            <p className="text-base sm:text-lg text-white/85 max-w-md leading-relaxed font-normal">
              Sync multi-tab Google Sheets, assign leads to your team, manage
              calendar follow-ups, and close deals faster from one calm workspace.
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

          {/* Floating Real-Time Notification Bubbles (Over Right-Center of Photo) */}
          <div className="lg:col-span-6 flex flex-col items-start lg:items-center justify-end gap-3 pb-2">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="bg-[#6b39f4] text-white rounded-2xl p-4 shadow-2xl w-full max-w-[300px] space-y-3"
            >
              <p className="text-[13px] font-medium leading-snug">
                {bubbleClosed
                  ? "🎉 Congratulations! Bali lead marked Won / Closed."
                  : "Hey 👋 New Bali lead arrived from Australia Form!"}
              </p>
              <button
                type="button"
                onClick={() => setBubbleClosed((v) => !v)}
                className="w-full py-2.5 px-4 rounded-xl bg-white/18 hover:bg-white/25 text-white text-xs font-semibold transition cursor-pointer"
              >
                {bubbleClosed ? "Reset Lead Status" : "Mark Deal Closed"}
              </button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.32 }}
              className="bg-black/60 backdrop-blur-md text-white/95 rounded-2xl px-4 py-3 border border-white/12 w-full max-w-[300px] flex items-center gap-3 shadow-xl lg:ml-10"
            >
              <div className="w-7 h-7 rounded-full bg-amber-300/90 text-black font-bold text-[11px] flex items-center justify-center shrink-0">
                SR
              </div>
              <p className="text-xs leading-snug text-white/90">
                Looking for a 7-night Bali package from Sydney for 4 travellers.
              </p>
            </motion.div>
          </div>
        </div>

        {/* Bottom Trust Strip + Scroll Arrow */}
        <div className="relative z-10 max-w-[1380px] w-full mx-auto px-5 sm:px-8 pb-6 flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 sm:gap-8 text-white/85">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight">Supabase</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-white/60">
                Auth &amp; DB
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight">8 Tabs</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-white/60">
                Live Sheet Sync
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight">FullCalendar</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-white/60">
                Follow-ups
              </span>
            </div>
          </div>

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
              MULTI-TAB GOOGLE SHEETS ENGINE
            </span>
            <h2 className="text-4xl sm:text-5xl font-black tracking-[-0.04em] leading-[0.98] text-black">
              Every worksheet tab, neatly routed.
            </h2>
            <p className="text-base text-neutral-600 leading-relaxed max-w-lg">
              Your leads arrive across destination tabs — Bali, New Zealand, Vietnam,
              Fiji, Dubai, Thailand, and Singapore. FlyCRM imports every tab with its
              real sheet timestamp and preserves every CRM status update.
            </p>

            {/* Interactive Tab Switcher */}
            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                Click a destination tab to preview synced data:
              </p>
              <div className="flex flex-wrap gap-2">
                {WORKSHEET_TABS.map((tab) => {
                  const active = tab.name === selectedTab;
                  return (
                    <button
                      key={tab.name}
                      type="button"
                      onClick={() => setSelectedTab(tab.name)}
                      className={cn(
                        "px-3.5 py-2 rounded-full font-mono text-[11px] font-semibold uppercase tracking-wider border transition cursor-pointer",
                        active
                          ? "bg-black text-white border-black"
                          : "bg-neutral-100 text-neutral-700 border-neutral-200 hover:bg-neutral-200"
                      )}
                    >
                      {tab.name}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTabInfo.name}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="rounded-2xl bg-[#f5f5f7] border border-neutral-200 p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#6b39f4] font-bold">
                      SOURCE: {activeTabInfo.name}
                    </p>
                    <p className="text-sm font-semibold text-black mt-0.5">
                      {activeTabInfo.campaign}
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {activeTabInfo.sample}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-2xl font-black tracking-tight text-black block">
                      {activeTabInfo.leads}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-neutral-500">
                      Leads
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
                alt="Specialists reviewing travel leads and follow-ups in a studio office"
                width={1200}
                height={900}
                className="w-full h-[380px] sm:h-[460px] object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 bg-black/80 backdrop-blur-md text-white rounded-2xl p-4 flex items-center justify-between gap-4 border border-white/10">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#80ff2e]">
                    ZERO DUPLICATES
                  </p>
                  <p className="text-sm font-semibold mt-0.5">
                    554 leads synced cleanly with original timestamps
                  </p>
                </div>
                <Link
                  href={sessionRole ? dashboardHref : "/login"}
                  className="shrink-0 bg-white text-black font-mono text-[11px] font-bold uppercase tracking-wider px-4 py-2.5 rounded-full hover:bg-neutral-100 transition"
                >
                  VIEW LEADS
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
            <div className="space-y-3 max-w-xl">
              <span className="font-mono text-[11px] font-bold tracking-[0.16em] uppercase text-[#80ff2e]">
                INSIDE THE PLATFORM
              </span>
              <h2 className="text-4xl sm:text-5xl font-black tracking-[-0.04em] leading-[0.98]">
                Built for speed, clarity, and accountability.
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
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
                src="/images/workflow-studio.jpg"
                alt="Sales lead reviewing follow-ups on a tablet in evening studio"
                fill
                sizes="(max-width: 1380px) 100vw, 1380px"
                className="object-cover object-center"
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
                  <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-lg">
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

          {/* Full-Bleed Featured Editorial Portal Image */}
          <div className="relative rounded-3xl overflow-hidden min-h-[380px] sm:min-h-[430px] border border-neutral-200 shadow-xl flex items-center">
            <Image
              src="/images/portal-desk.jpg"
              alt="Sales specialist talking with a lead on a wireless headset by a sunlit studio window"
              fill
              sizes="(max-width: 1380px) 100vw, 1380px"
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-transparent" />

            <div className="relative z-10 p-7 sm:p-12 max-w-xl text-white space-y-5">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#80ff2e] text-black font-mono text-[10px] font-bold tracking-widest uppercase">
                {previewRole === "admin" ? "ADMIN COMMAND CENTER" : "EMPLOYEE SALES DESK"}
              </span>
              <h3 className="text-3xl sm:text-4xl font-black tracking-[-0.03em] leading-[1.0]">
                {previewRole === "admin"
                  ? "See every tab, agent, and conversion rate."
                  : "Focus only on the leads assigned to you."}
              </h3>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                {previewRole === "admin"
                  ? "Assign leads in bulk, audit team activity logs, and sync all 8 destination worksheets in seconds."
                  : "Log internal CRM notes, manage daily callback queues, and celebrate every Won deal."}
              </p>
              <Link
                href={
                  sessionRole
                    ? dashboardHref
                    : "/login"
                }
                className="inline-flex items-center gap-2 bg-[#ea00ff] hover:bg-[#d500e8] text-white font-mono text-xs font-bold uppercase tracking-wider px-7 py-3.5 rounded-full shadow-lg transition"
              >
                {previewRole === "admin" ? "ADMIN LOGIN" : "EMPLOYEE LOGIN"}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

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
                  "View all 8 worksheet tabs & bulk assign leads",
                  "Trigger Sync Leads & export filtered CSVs",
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
              Modern Lead Management CRM powered by Supabase and multi-tab Google
              Sheets synchronization.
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
