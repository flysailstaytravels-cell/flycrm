import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAppSettingsAndStatuses,
  getFollowUpsList,
  getLeadsList,
} from "@/lib/data/queries";
import { calculateOverviewMetrics } from "@/lib/reports/metrics";
import { formatDateTimeInTz } from "@/lib/utils/format";
import { Button, Card, StatusBadge } from "@/components/ui/primitives";
import type { Profile } from "@/types/database";

export default async function AdminEmployeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePageAuth("admin");
  const { id } = await params;
  const supabase = await createClient();

  const { data: employee } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!employee) notFound();

  const emp = employee as Profile;
  const [{ settings, statuses }, { leads }, followUps] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getLeadsList(supabase, {
      role: "admin",
      userId: id,
      employeeId: id,
      pageSize: 100,
    }),
    getFollowUpsList(supabase, { role: "admin", userId: id, employeeId: id }),
  ]);

  const metrics = calculateOverviewMetrics(leads, followUps, statuses);
  const statusColorMap = new Map(statuses.map((s) => [s.name, s.color]));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/employees">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{emp.full_name}</h1>
          <p className="text-sm text-slate-500">
            {emp.email} • {emp.role} • {emp.is_active ? "Active" : "Deactivated"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">Assigned Leads</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{metrics.totalLeads}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Won Leads</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{metrics.wonLeads}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Conversion Rate</p>
          <p className="text-2xl font-bold text-indigo-600 mt-1">
            {metrics.conversionRate}%
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Overdue Follow-ups</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {metrics.overdueFollowUps}
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">
            Assigned Leads ({leads.length})
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {leads.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">
              No leads currently assigned to this employee.
            </p>
          ) : (
            leads.map((lead) => (
              <div
                key={lead.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{lead.name}</p>
                  <p className="text-xs text-slate-500">
                    {lead.phone} • {lead.source} • Created{" "}
                    {formatDateTimeInTz(lead.created_at, settings.business_timezone)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge
                    status={lead.status}
                    color={statusColorMap.get(lead.status) ?? "#6366f1"}
                  />
                  <Link href={`/admin/leads/${lead.id}`}>
                    <Button size="sm" variant="outline">
                      Open <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
