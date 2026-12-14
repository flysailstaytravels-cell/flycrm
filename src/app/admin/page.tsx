import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getActivityFeed,
  getAllProfiles,
  getAppSettingsAndStatuses,
  getDistinctLeadSources,
  getFollowUpsList,
  getGoogleSheetsAdminData,
  getLeadsForAnalytics,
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
  const [ctx, params, supabase] = await Promise.all([
    requirePageAuth("admin"),
    searchParams,
    createClient(),
  ]);

  const preset = (params.preset as DatePreset) ?? "last_30_days";
  const { from, to } = resolveDateRange(preset, params.from, params.to);

  const [
    { settings, statuses },
    profiles,
    followUps,
    activityLogs,
    sheetsData,
    leads,
    cachedSources,
  ] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getAllProfiles(supabase),
    getFollowUpsList(supabase, {
      role: "admin",
      userId: ctx.userId,
      employeeId: params.employee,
    }),
    getActivityFeed(supabase, { role: "admin", userId: ctx.userId, limit: 8 }),
    getGoogleSheetsAdminData(supabase),
    getLeadsForAnalytics(supabase, {
      role: "admin",
      userId: ctx.userId,
      from: from?.toISOString(),
      to: to?.toISOString(),
      employeeId: params.employee,
      source: params.source,
      status: params.status,
    }),
    getDistinctLeadSources(),
  ]);

  const metrics = calculateOverviewMetrics(leads, followUps, statuses);
  const now = Date.now();
  const overdueFollowUps = followUps.filter(
    (f) => f.status === "Pending" && new Date(f.follow_up_at).getTime() < now
  );
  const upcomingFollowUps = followUps.filter(
    (f) => f.status === "Pending" && new Date(f.follow_up_at).getTime() >= now
  );

  const sources =
    cachedSources.length > 0
      ? cachedSources
      : Array.from(new Set(leads.map((l) => l.source))).sort();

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
      recentLeads={(leads.slice(0, 6) as LeadWithAssignee[])}
      recentActivity={activityLogs}
      recentSync={sheetsData.syncLogs[0] ?? null}
      statuses={statuses}
      employees={profiles}
      sources={sources}
      timezone={settings.business_timezone}
    />
  );
}
