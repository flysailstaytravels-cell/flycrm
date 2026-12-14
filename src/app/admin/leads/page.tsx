import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAllProfiles,
  getAppSettingsAndStatuses,
  getDistinctLeadSources,
  getLeadsList,
} from "@/lib/data/queries";
import { resolveDateRange, type DatePreset } from "@/lib/utils/format";
import { LeadsWorkspace } from "@/components/leads/LeadsWorkspace";

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [ctx, params, supabase] = await Promise.all([
    requirePageAuth("admin"),
    searchParams,
    createClient(),
  ]);

  const page = Math.max(1, Number(params.page ?? 1));
  const pageSize = 25;
  const preset = (params.preset as DatePreset) ?? "today";
  const { from, to } = resolveDateRange(preset, params.from, params.to);

  const [{ settings, statuses }, profiles, { leads, totalCount }, sources] =
    await Promise.all([
      getAppSettingsAndStatuses(supabase),
      getAllProfiles(supabase),
      getLeadsList(supabase, {
        role: "admin",
        userId: ctx.userId,
        search: params.search,
        status: params.status,
        source: params.source,
        employeeId: params.employee,
        from: from?.toISOString(),
        to: to?.toISOString(),
        sort: (params.sort as "newest" | "oldest" | "next_follow_up" | "status") ?? "newest",
        page,
        pageSize,
        includeArchived: params.archived === "true",
      }),
      getDistinctLeadSources(),
    ]);

  return (
    <LeadsWorkspace
      role="admin"
      leads={leads}
      totalCount={totalCount}
      page={page}
      pageSize={pageSize}
      statuses={statuses}
      employees={profiles}
      sources={sources}
      timezone={settings.business_timezone}
      celebrateOnWon={settings.ui_preferences?.celebrateOnWon ?? true}
    />
  );
}
