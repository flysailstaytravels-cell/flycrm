import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAllProfiles,
  getAppSettingsAndStatuses,
  getFollowUpsList,
} from "@/lib/data/queries";
import {
  buildEmployeePerformance,
  calculateOverviewMetrics,
  groupLeadsByField,
} from "@/lib/reports/metrics";
import { resolveDateRange, type DatePreset } from "@/lib/utils/format";
import { ReportsWorkspace } from "@/components/reports/ReportsWorkspace";
import type { Lead } from "@/types/database";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const ctx = await requirePageAuth("admin");
  const params = await searchParams;
  const supabase = await createClient();

  const preset = (params.preset as DatePreset) ?? "last_30_days";
  const { from, to } = resolveDateRange(preset, params.from, params.to);

  const [{ statuses }, profiles, followUps] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getAllProfiles(supabase),
    getFollowUpsList(supabase, {
      role: "admin",
      userId: ctx.userId,
      employeeId: params.employee,
    }),
  ]);

  let leadsQuery = supabase.from("leads").select("*").eq("is_archived", false);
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
  const leads = (leadRows as Lead[]) ?? [];
  const sources = Array.from(new Set(leads.map((l) => l.source))).sort();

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
