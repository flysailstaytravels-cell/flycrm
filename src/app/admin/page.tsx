import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getActivityFeed,
  getAllProfiles,
  getAppSettingsAndStatuses,
  getFollowUpsList,
  getGoogleSheetsAdminData,
} from "@/lib/data/queries";
import {
  buildEmployeePerformance,
  calculateOverviewMetrics,
  groupLeadsByDay,
  groupLeadsByField,
} from "@/lib/reports/metrics";
import { resolveDateRange, type DatePreset } from "@/lib/utils/format";
import { DashboardOverview } from "@/components/dashboard/DashboardOverview";
import type { LeadWithAssignee } from "@/types/database";

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requirePageAuth("admin");
  const params = await searchParams;
  const supabase = await createClient();

  const preset = (params.preset as DatePreset) ?? "last_30_days";
  const { from, to } = resolveDateRange(preset, params.from, params.to);

  const [{ settings, statuses }, profiles, followUps, activityLogs, sheetsData] =
    await Promise.all([
      getAppSettingsAndStatuses(supabase),
      getAllProfiles(supabase),
      getFollowUpsList(supabase, {
        role: "admin",
        userId: "",
        employeeId: params.employee,
      }),
      getActivityFeed(supabase, { role: "admin", userId: "", limit: 10 }),
      getGoogleSheetsAdminData(supabase),
    ]);

  let leadsQuery = supabase
    .from("leads")
    .select(
      "*, assignee:profiles!leads_assigned_to_fkey(id, full_name, email, is_active)"
    )
    .eq("is_archived", false)
    .order("created_at", { ascending: false });

  if (from) leadsQuery = leadsQuery.gte("created_at", from.toISOString());
  if (to) leadsQuery = leadsQuery.lte("created_at", to.toISOString());
  if (params.employee && params.employee !== "all") {
    leadsQuery = leadsQuery.eq("assigned_to", params.employee);
  }
  if (params.source && params.source !== "all") {
    leadsQuery = leadsQuery.eq("source", params.source);
  }
  if (params.status && params.status !== "all") {
    leadsQuery = leadsQuery.eq("status", params.status);
  }

  const { data: leadRows } = await leadsQuery;
  const leads = (leadRows ?? []).map((row) => ({
    ...row,
    assignee: Array.isArray(row.assignee) ? row.assignee[0] ?? null : row.assignee,
  })) as LeadWithAssignee[];

  const metrics = calculateOverviewMetrics(leads, followUps, statuses);
  const now = Date.now();
  const overdueFollowUps = followUps.filter(
    (f) => f.status === "Pending" && new Date(f.follow_up_at).getTime() < now
  );
  const upcomingFollowUps = followUps.filter(
    (f) => f.status === "Pending" && new Date(f.follow_up_at).getTime() >= now
  );

  const sources = Array.from(new Set(leads.map((l) => l.source))).sort();

  return (
    <DashboardOverview
      role="admin"
      metrics={metrics}
      leadsOverTime={groupLeadsByDay(leads)}
      leadsByStatus={groupLeadsByField(leads, "status")}
      leadsBySource={groupLeadsByField(leads, "source")}
      employeePerf={buildEmployeePerformance(profiles, leads, followUps, statuses)}
      upcomingFollowUps={upcomingFollowUps}
      overdueFollowUps={overdueFollowUps}
      recentLeads={leads.slice(0, 6)}
      recentActivity={activityLogs}
      recentSync={sheetsData.syncLogs[0] ?? null}
      statuses={statuses}
      employees={profiles}
      sources={sources}
      timezone={settings.business_timezone}
    />
  );
}
