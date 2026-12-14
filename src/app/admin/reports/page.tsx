import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAllProfiles,
  getAppSettingsAndStatuses,
  getDistinctLeadSources,
  getFollowUpsList,
  getLeadsForAnalytics,
} from "@/lib/data/queries";
import {
  buildEmployeePerformance,
  calculateOverviewMetrics,
  groupLeadsByField,
} from "@/lib/reports/metrics";
import { resolveDateRange, type DatePreset } from "@/lib/utils/format";
import { ReportsWorkspace } from "@/components/reports/ReportsWorkspace";

export default async function AdminReportsPage({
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

  const [{ statuses }, profiles, followUps, leads, cachedSources] =
    await Promise.all([
      getAppSettingsAndStatuses(supabase),
      getAllProfiles(supabase),
      getFollowUpsList(supabase, {
        role: "admin",
        userId: ctx.userId,
        employeeId: params.employee,
      }),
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

  const sources =
    cachedSources.length > 0
      ? cachedSources
      : Array.from(new Set(leads.map((l) => l.source))).sort();

  return (
    <ReportsWorkspace
      role="admin"
      metrics={calculateOverviewMetrics(leads, followUps, statuses)}
      byStatus={groupLeadsByField(leads, "status")}
      bySource={groupLeadsByField(leads, "source")}
      byCampaign={groupLeadsByField(leads, "campaign")}
      employeePerf={buildEmployeePerformance(profiles, leads, followUps, statuses)}
      employees={profiles}
      statuses={statuses}
      sources={sources}
    />
  );
}
