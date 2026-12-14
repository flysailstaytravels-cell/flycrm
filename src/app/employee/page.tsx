import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getActivityFeed,
  getAppSettingsAndStatuses,
  getFollowUpsList,
} from "@/lib/data/queries";
import {
  calculateOverviewMetrics,
  groupLeadsByDay,
  groupLeadsByField,
} from "@/lib/reports/metrics";
import { resolveDateRange, type DatePreset } from "@/lib/utils/format";
import { DashboardOverview } from "@/components/dashboard/DashboardOverview";
import type { LeadWithAssignee } from "@/types/database";

export default async function EmployeeDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const ctx = await requirePageAuth("employee");
  const params = await searchParams;
  const supabase = await createClient();

  const preset = (params.preset as DatePreset) ?? "last_30_days";
  const { from, to } = resolveDateRange(preset, params.from, params.to);

  const [{ settings, statuses }, followUps, activityLogs] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getFollowUpsList(supabase, { role: "employee", userId: ctx.userId }),
    getActivityFeed(supabase, { role: "employee", userId: ctx.userId, limit: 10 }),
  ]);

  let leadsQuery = supabase
    .from("leads")
    .select("*")
    .eq("assigned_to", ctx.userId)
    .eq("is_archived", false)
    .order("created_at", { ascending: false });

  if (from) leadsQuery = leadsQuery.gte("created_at", from.toISOString());
  if (to) leadsQuery = leadsQuery.lte("created_at", to.toISOString());

  const { data: leadRows } = await leadsQuery;
  const leads = (leadRows ?? []) as LeadWithAssignee[];

  const metrics = calculateOverviewMetrics(leads, followUps, statuses);
  const now = Date.now();
  const overdueFollowUps = followUps.filter(
    (f) => f.status === "Pending" && new Date(f.follow_up_at).getTime() < now
  );
  const upcomingFollowUps = followUps.filter(
    (f) => f.status === "Pending" && new Date(f.follow_up_at).getTime() >= now
  );

  return (
    <DashboardOverview
      role="employee"
      metrics={metrics}
      leadsOverTime={groupLeadsByDay(leads)}
      leadsByStatus={groupLeadsByField(leads, "status")}
      leadsBySource={[]}
      employeePerf={[]}
      upcomingFollowUps={upcomingFollowUps}
      overdueFollowUps={overdueFollowUps}
      recentLeads={leads.slice(0, 6)}
      recentActivity={activityLogs}
      recentSync={null}
      statuses={statuses}
      employees={[]}
      sources={[]}
      timezone={settings.business_timezone}
    />
  );
}
