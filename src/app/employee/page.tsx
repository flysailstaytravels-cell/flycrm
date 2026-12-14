import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getActivityFeed,
  getAppSettingsAndStatuses,
  getFollowUpsList,
  getLeadsForAnalytics,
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
  const [ctx, params, supabase] = await Promise.all([
    requirePageAuth("employee"),
    searchParams,
    createClient(),
  ]);

  const preset = (params.preset as DatePreset) ?? "last_30_days";
  const { from, to } = resolveDateRange(preset, params.from, params.to);

  const [{ settings, statuses }, followUps, activityLogs, leads] =
    await Promise.all([
      getAppSettingsAndStatuses(supabase),
      getFollowUpsList(supabase, { role: "employee", userId: ctx.userId }),
      getActivityFeed(supabase, { role: "employee", userId: ctx.userId, limit: 8 }),
      getLeadsForAnalytics(supabase, {
        role: "employee",
        userId: ctx.userId,
        from: from?.toISOString(),
        to: to?.toISOString(),
      }),
    ]);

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
      recentLeads={(leads.slice(0, 6) as LeadWithAssignee[])}
      recentActivity={activityLogs}
      recentSync={null}
      statuses={statuses}
      employees={[]}
      sources={[]}
      timezone={settings.business_timezone}
    />
  );
}
