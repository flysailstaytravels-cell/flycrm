"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  TrendingUp,
  UserCheck,
  UserMinus,
  Users,
  XCircle,
} from "lucide-react";
import { formatDateTimeInTz } from "@/lib/utils/format";
import { Card, Select, StatusBadge } from "@/components/ui/primitives";
import { DateRangeFilter } from "@/components/ui/DateRangeFilter";
import type {
  ActivityLog,
  FollowUpWithRelations,
  LeadStatusConfig,
  LeadWithAssignee,
  Profile,
  SyncLog,
  UserRole,
} from "@/types/database";
import type {
  EmployeePerformanceRow,
  OverviewMetrics,
} from "@/lib/reports/metrics";

const CHART_COLORS = [
  "#0c0c0e",
  "#6b39f4",
  "#10b981",
  "#ea00ff",
  "#f59e0b",
  "#0ea5e9",
  "#14b8a6",
  "#ef4444",
];

function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  accentClass = "bg-neutral-100 text-neutral-900",
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass?: string;
}) {
  return (
    <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.15 }}>
      <Card className="p-4.5 h-full">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500">
              {label}
            </p>
            <p className="text-2xl font-black tracking-tight text-neutral-950 mt-1.5">
              {value}
            </p>
            {subtext ? (
              <p className="text-[11px] text-neutral-400 mt-1">{subtext}</p>
            ) : null}
          </div>
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accentClass}`}
          >
            <Icon className="w-4 h-4" />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export function DashboardOverview({
  role,
  metrics,
  leadsOverTime,
  leadsByStatus,
  leadsBySource,
  employeePerf,
  upcomingFollowUps,
  overdueFollowUps,
  recentLeads,
  recentActivity,
  recentSync,
  statuses,
  employees,
  sources,
  timezone,
}: {
  role: UserRole;
  metrics: OverviewMetrics;
  leadsOverTime: { date: string; count: number; won: number }[];
  leadsByStatus: { name: string; count: number }[];
  leadsBySource: { name: string; count: number }[];
  employeePerf: EmployeePerformanceRow[];
  upcomingFollowUps: FollowUpWithRelations[];
  overdueFollowUps: FollowUpWithRelations[];
  recentLeads: LeadWithAssignee[];
  recentActivity: ActivityLog[];
  recentSync: SyncLog | null;
  statuses: LeadStatusConfig[];
  employees: Profile[];
  sources: string[];
  timezone: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const statusColorMap = new Map(statuses.map((s) => [s.name, s.color]));
  const leadBase = role === "admin" ? "/admin/leads" : "/employee/leads";

  function updateFilter(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    router.push(`${pathname}?${next.toString()}`);
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-neutral-950">
          {role === "admin" ? "Admin Overview" : "My Dashboard"}
        </h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          {role === "admin"
            ? "Live team pipeline, follow-up health, and Google Sheets synchronization."
            : "Your assigned leads, upcoming follow-ups, and personal conversion metrics."}
        </p>
      </div>

      {/* Filters Card */}
      <Card className="p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <DateRangeFilter defaultPreset="last_30_days" />

        {role === "admin" ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={searchParams.get("employee") ?? "all"}
              onChange={(e) => updateFilter("employee", e.target.value)}
              className="w-44 h-9 text-xs"
              aria-label="Filter by employee"
            >
              <option value="all">All Employees</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name}
                </option>
              ))}
            </Select>
            <Select
              value={searchParams.get("source") ?? "all"}
              onChange={(e) => updateFilter("source", e.target.value)}
              className="w-40 h-9 text-xs"
              aria-label="Filter by source"
            >
              <option value="all">All Sources</option>
              {sources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </Select>
            <Select
              value={searchParams.get("status") ?? "all"}
              onChange={(e) => updateFilter("status", e.target.value)}
              className="w-40 h-9 text-xs"
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
      </Card>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <KpiCard
          label={role === "admin" ? "Total Leads" : "My Total Leads"}
          value={metrics.totalLeads}
          icon={Users}
        />
        <KpiCard
          label={role === "admin" ? "New Leads" : "New Assigned"}
          value={metrics.newLeads}
          icon={TrendingUp}
          accentClass="bg-sky-50 text-sky-600"
        />
        {role === "admin" ? (
          <>
            <KpiCard
              label="Unassigned Leads"
              value={metrics.unassignedLeads}
              icon={UserMinus}
              accentClass="bg-amber-50 text-amber-600"
            />
            <KpiCard
              label="Assigned Leads"
              value={metrics.assignedLeads}
              icon={UserCheck}
              accentClass="bg-indigo-50 text-indigo-600"
            />
          </>
        ) : null}
        <KpiCard
          label="In Progress"
          value={metrics.inProgressLeads}
          icon={Clock}
          accentClass="bg-violet-50 text-violet-600"
        />
        <KpiCard
          label="Due Today"
          value={metrics.followUpDueToday}
          icon={Clock}
          accentClass="bg-blue-50 text-blue-600"
        />
        <KpiCard
          label="Overdue Follow-ups"
          value={metrics.overdueFollowUps}
          icon={AlertTriangle}
          accentClass="bg-amber-50 text-amber-600"
        />
        <KpiCard
          label="Won / Closed"
          value={metrics.wonLeads}
          icon={CheckCircle2}
          accentClass="bg-emerald-50 text-emerald-600"
        />
        <KpiCard
          label="Lost Leads"
          value={metrics.lostLeads}
          icon={XCircle}
          accentClass="bg-rose-50 text-rose-600"
        />
        <KpiCard
          label={role === "admin" ? "Conversion Rate" : "My Conversion Rate"}
          value={`${metrics.conversionRate}%`}
          subtext="Won ÷ Eligible Leads"
          icon={TrendingUp}
          accentClass="bg-emerald-50 text-emerald-600"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            {role === "admin" ? "Leads Received Over Time" : "My Lead Performance Trend"}
          </h2>
          <div className="h-64">
            {leadsOverTime.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No lead activity in selected period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={leadsOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Leads"
                    stroke="#0c0c0e"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="won"
                    name="Won"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            {role === "admin" ? "Leads by Status" : "My Lead Status Distribution"}
          </h2>
          <div className="h-64">
            {leadsByStatus.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No status data
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={leadsByStatus}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {leadsByStatus.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={
                          statusColorMap.get(entry.name) ??
                          CHART_COLORS[idx % CHART_COLORS.length]
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Admin-only Charts Row */}
      {role === "admin" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">
              Leads by Source
            </h2>
            <div className="h-64">
              {leadsBySource.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No source data
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={leadsBySource}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Leads" fill="#6b39f4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">
              Employee Lead Distribution & Conversions
            </h2>
            <div className="h-64">
              {employeePerf.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No active employees
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={employeePerf}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="employeeName"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip />
                    <Bar
                      dataKey="totalAssigned"
                      name="Assigned"
                      fill="#0c0c0e"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="wonLeads"
                      name="Won"
                      fill="#10b981"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {/* Operational Widgets Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming & Overdue Follow-ups */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Overdue & Upcoming Follow-ups
            </h2>
            <Link
              href={role === "admin" ? "/admin/follow-ups" : "/employee/follow-ups"}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-0.5"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {overdueFollowUps.slice(0, 3).map((fu) => (
              <Link
                key={fu.id}
                href={`${leadBase}/${fu.lead_id}`}
                className="block p-3 rounded-xl border border-amber-200 bg-amber-50/60 hover:bg-amber-50 transition"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 truncate">
                    {fu.lead?.name ?? fu.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 text-[10px] font-semibold">
                    Overdue
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  {fu.follow_up_type} • {formatDateTimeInTz(fu.follow_up_at, timezone)}
                </p>
              </Link>
            ))}

            {upcomingFollowUps.slice(0, 4).map((fu) => (
              <Link
                key={fu.id}
                href={`${leadBase}/${fu.lead_id}`}
                className="block p-3 rounded-xl border border-slate-200/80 hover:border-indigo-200 hover:bg-indigo-50/30 transition"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 truncate">
                    {fu.lead?.name ?? fu.title}
                  </span>
                  <span className="text-[11px] text-indigo-600 font-medium">
                    {fu.follow_up_type}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {formatDateTimeInTz(fu.follow_up_at, timezone)}
                </p>
              </Link>
            ))}

            {overdueFollowUps.length === 0 && upcomingFollowUps.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                No overdue or upcoming follow-ups.
              </p>
            ) : null}
          </div>
        </Card>

        {/* Recent Leads */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              {role === "admin" ? "Recent Leads" : "My Recent Leads"}
            </h2>
            <Link
              href={leadBase}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-0.5"
            >
              All leads <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentLeads.slice(0, 5).map((lead) => (
              <Link
                key={lead.id}
                href={`${leadBase}/${lead.id}`}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 transition"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {lead.name}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {lead.phone} • {lead.source}
                  </p>
                </div>
                <StatusBadge
                  status={lead.status}
                  color={statusColorMap.get(lead.status) ?? "#6366f1"}
                />
              </Link>
            ))}
            {recentLeads.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No recent leads.</p>
            ) : null}
          </div>
        </Card>

        {/* Recent Activity & Sync Status */}
        <div className="space-y-5">
          {role === "admin" ? (
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  Google Sheet Sync
                </h2>
                <span className="text-[11px] font-medium text-slate-400">
                  Backend Managed
                </span>
              </div>
              {recentSync ? (
                <div className="text-xs space-y-1 bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 capitalize">
                      Status: {recentSync.status}
                    </span>
                    <span className="text-slate-400">
                      {formatDateTimeInTz(recentSync.started_at, timezone)}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    +{recentSync.inserted_count} inserted • {recentSync.updated_count}{" "}
                    updated • {recentSync.skipped_count} skipped
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No Google Sheet sync has been run yet.
                </p>
              )}
            </Card>
          ) : null}

          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                {role === "admin" ? "Recent Team Activity" : "My Recent Activity"}
              </h2>
              <Link
                href={role === "admin" ? "/admin/activity" : "/employee/activity"}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Full log
              </Link>
            </div>
            <div className="space-y-2.5">
              {recentActivity.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="text-xs border-l-2 border-indigo-200 pl-2.5 py-0.5"
                >
                  <p className="text-slate-800">{item.summary}</p>
                  <p className="text-[11px] text-slate-400">
                    {item.actor?.full_name ?? "System"} •{" "}
                    {formatDateTimeInTz(item.created_at, timezone)}
                  </p>
                </div>
              ))}
              {recentActivity.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  No recent activity recorded.
                </p>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
