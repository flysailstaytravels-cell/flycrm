import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAppSettingsAndStatuses, getFollowUpsList } from "@/lib/data/queries";
import { calculateOverviewMetrics, groupLeadsByField } from "@/lib/reports/metrics";
import { resolveDateRange, type DatePreset } from "@/lib/utils/format";
import { ReportsWorkspace } from "@/components/reports/ReportsWorkspace";
import type { Lead } from "@/types/database";

export default async function EmployeeReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const ctx = await requirePageAuth("employee");
  const params = await searchParams;
  const supabase = await createClient();

  const preset = (params.preset as DatePreset) ?? "last_30_days";
  const { from, to } = resolveDateRange(preset, params.from, params.to);

  const [{ statuses }, followUps] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getFollowUpsList(supabase, { role: "employee", userId: ctx.userId }),
  ]);

  let leadsQuery = supabase
    .from("leads")
    .select("*")
    .eq("assigned_to", ctx.userId)
    .eq("is_archived", false);
  if (from) leadsQuery = leadsQuery.gte("created_at", from.toISOString());
  if (to) leadsQuery = leadsQuery.lte("created_at", to.toISOString());

  const { data: leadRows } = await leadsQuery;
  const leads = (leadRows as Lead[]) ?? [];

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
