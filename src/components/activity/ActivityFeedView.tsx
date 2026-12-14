"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Activity } from "lucide-react";
import { formatDateTimeInTz } from "@/lib/utils/format";
import { Card, EmptyState, Select } from "@/components/ui/primitives";
import type { ActivityLog, Profile, UserRole } from "@/types/database";

const ACTION_TYPES = [
  "auth_login",
  "lead_created",
  "lead_updated",
  "lead_assigned",
  "lead_reassigned",
  "status_changed",
  "lead_won",
  "lead_lost",
  "lead_archived",
  "note_added",
  "follow_up_created",
  "follow_up_rescheduled",
  "follow_up_completed",
  "follow_up_cancelled",
  "google_sheets_sync",
];

export function ActivityFeedView({
  role,
  logs,
  employees,
  timezone,
}: {
  role: UserRole;
  logs: ActivityLog[];
  employees: Profile[];
  timezone: string;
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

  const leadBase = role === "admin" ? "/admin/leads" : "/employee/leads";

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-neutral-950">
            {role === "admin" ? "Global Activity Logs" : "My Activity History"}
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Append-only audit trail of CRM updates, status transitions, and follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {role === "admin" ? (
            <Select
              value={searchParams.get("employee") ?? "all"}
              onChange={(e) => updateParam("employee", e.target.value)}
              className="w-44"
            >
              <option value="all">All Users</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.full_name}
                </option>
              ))}
            </Select>
          ) : null}

          <Select
            value={searchParams.get("action") ?? "all"}
            onChange={(e) => updateParam("action", e.target.value)}
            className="w-48"
          >
            <option value="all">All Action Types</option>
            {ACTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {type.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <Card className="overflow-hidden">
        {logs.length === 0 ? (
          <EmptyState
            icon={<Activity className="w-6 h-6" />}
            title="No activity logs found"
            description="Meaningful actions such as lead updates, follow-ups, and sync runs appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-500">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Lead</th>
                  <th className="py-3 px-4">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTimeInTz(log.created_at, timezone)}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {log.actor?.full_name ?? "System"}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                        {log.action_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {log.lead ? (
                        <Link
                          href={`${leadBase}/${log.lead.id}`}
                          className="text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          {log.lead.name}
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
