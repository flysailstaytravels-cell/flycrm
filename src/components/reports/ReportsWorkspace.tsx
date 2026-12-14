"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Info } from "lucide-react";
import { Card, Select } from "@/components/ui/primitives";
import { DateRangeFilter } from "@/components/ui/DateRangeFilter";
import type { LeadStatusConfig, Profile, UserRole } from "@/types/database";
import type {
  EmployeePerformanceRow,
  OverviewMetrics,
} from "@/lib/reports/metrics";

export function ReportsWorkspace({
  role,
  metrics,
  byStatus,
  bySource,
  byCampaign,
  employeePerf,
  employees,
  statuses,
  sources,
}: {
  role: UserRole;
  metrics: OverviewMetrics;
  byStatus: { name: string; count: number }[];
  bySource: { name: string; count: number }[];
  byCampaign: { name: string; count: number }[];
  employeePerf: EmployeePerformanceRow[];
  employees: Profile[];
  statuses: LeadStatusConfig[];
  sources: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    router.push(`${pathname}?${next.toString()}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-neutral-950">
          {role === "admin" ? "Reports & Analytics" : "My Performance Reports"}
        </h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          {role === "admin"
            ? "Pipeline conversion, follow-up completion, and team velocity."
            : "Your personal lead conversion and follow-up completion analytics."}
        </p>
      </div>

      <Card className="p-3.5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <DateRangeFilter defaultPreset="last_30_days" />
        </div>

        {role === "admin" ? (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Select
              value={searchParams.get("employee") ?? "all"}
              onChange={(e) => updateParam("employee", e.target.value)}
              className="w-full h-9 text-xs"
            >
              <option value="all">All Employees</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.full_name}
                </option>
              ))}
            </Select>
            <Select
              value={searchParams.get("source") ?? "all"}
              onChange={(e) => updateParam("source", e.target.value)}
              className="w-full h-9 text-xs"
            >
              <option value="all">All Sources</option>
              {sources.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Select
              value={searchParams.get("status") ?? "all"}
              onChange={(e) => updateParam("status", e.target.value)}
              className="w-full h-9 text-xs"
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

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">Eligible Leads</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{metrics.totalLeads}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Conversion Rate</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {metrics.conversionRate}%
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Follow-up Completion</p>
          <p className="text-2xl font-bold text-indigo-600 mt-1">
            {metrics.followUpCompletionRate}%
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Avg. Time to First Contact</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {metrics.avgHoursToFirstContact !== null
              ? `${metrics.avgHoursToFirstContact}h`
              : "—"}
          </p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            Pipeline Breakdown by Status
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip />
                <Bar dataKey="count" name="Leads" fill="#0c0c0e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            {role === "admin" ? "Leads by Source" : "Leads by Campaign"}
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={role === "admin" ? bySource : byCampaign}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip />
                <Bar dataKey="count" name="Leads" fill="#6b39f4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Admin-only Employee Performance Table */}
      {role === "admin" ? (
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              Employee-wise Performance
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Assigned</th>
                  <th className="py-3 px-4">Active</th>
                  <th className="py-3 px-4">Won</th>
                  <th className="py-3 px-4">Lost</th>
                  <th className="py-3 px-4">Conversion</th>
                  <th className="py-3 px-4">Follow-up Completion</th>
                  <th className="py-3 px-4">Overdue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employeePerf.map((row) => (
                  <tr key={row.employeeId} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {row.employeeName}
                    </td>
                    <td className="py-3 px-4">{row.totalAssigned}</td>
                    <td className="py-3 px-4">{row.activeLeads}</td>
                    <td className="py-3 px-4 text-emerald-700 font-semibold">
                      {row.wonLeads}
                    </td>
                    <td className="py-3 px-4 text-rose-600">{row.lostLeads}</td>
                    <td className="py-3 px-4 font-medium">{row.conversionRate}%</td>
                    <td className="py-3 px-4 font-medium">
                      {row.followUpCompletionRate}%
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={
                          row.overdueFollowUps > 0
                            ? "text-amber-700 font-semibold"
                            : "text-slate-500"
                        }
                      >
                        {row.overdueFollowUps}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {/* Metric Formula Definitions (Section 10.3) */}
      <Card className="p-5 bg-slate-50/70">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5 mb-3">
          <Info className="w-3.5 h-3.5 text-indigo-600" />
          Metric Formula Definitions
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-600">
          <p>
            <strong className="text-slate-800">Conversion Rate:</strong> Won leads ÷
            eligible leads in the selected period × 100.
          </p>
          <p>
            <strong className="text-slate-800">Follow-up Completion Rate:</strong>{" "}
            Completed follow-ups ÷ (Completed + Pending follow-ups) × 100 (cancelled
            excluded).
          </p>
          <p>
            <strong className="text-slate-800">Overdue Follow-ups:</strong> Pending
            follow-ups whose scheduled timestamp is earlier than the current time.
          </p>
          <p>
            <strong className="text-slate-800">Lead Age:</strong> Current timestamp
            minus lead creation timestamp.
          </p>
        </div>
      </Card>
    </div>
  );
}
