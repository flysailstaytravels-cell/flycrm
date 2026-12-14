import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAppSettingsAndStatuses,
  getFollowUpsList,
  getLeadsForAnalytics,
} from "@/lib/data/queries";
import { calculateOverviewMetrics, groupLeadsByField } from "@/lib/reports/metrics";
import { resolveDateRange, type DatePreset } from "@/lib/utils/format";
import { ReportsWorkspace } from "@/components/reports/ReportsWorkspace";

export default async function EmployeeReportsPage({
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

  const [{ statuses }, followUps, leads] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getFollowUpsList(supabase, { role: "employee", userId: ctx.userId }),
    getLeadsForAnalytics(supabase, {
      role: "employee",
      userId: ctx.userId,
      from: from?.toISOString(),
      to: to?.toISOString(),
    }),
  ]);

  return (
    <ReportsWorkspace
      role="employee"
      metrics={calculateOverviewMetrics(leads, followUps, statuses)}
      byStatus={groupLeadsByField(leads, "status")}
      bySource={[]}
      byCampaign={groupLeadsByField(leads, "campaign")}
      employeePerf={[]}
      employees={[]}
      statuses={statuses}
      sources={[]}
    />
  );
}
