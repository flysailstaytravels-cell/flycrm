import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAppSettingsAndStatuses, getLeadsList } from "@/lib/data/queries";
import { resolveDateRange, type DatePreset } from "@/lib/utils/format";
import { LeadsWorkspace } from "@/components/leads/LeadsWorkspace";

export default async function EmployeeLeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const ctx = await requirePageAuth("employee");
  const params = await searchParams;
  const supabase = await createClient();

  const page = Math.max(1, Number(params.page ?? 1));
  const pageSize = 25;
  const preset = (params.preset as DatePreset) ?? "today";
  const { from, to } = resolveDateRange(preset, params.from, params.to);

  const [{ settings, statuses }, { leads, totalCount }] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getLeadsList(supabase, {
      role: "employee",
      userId: ctx.userId,
      search: params.search,
      status: params.status,
      source: params.source,
      from: from?.toISOString(),
      to: to?.toISOString(),
      sort:
        (params.sort as "newest" | "oldest" | "next_follow_up" | "status") ??
        "newest",
      page,
      pageSize,
    }),
  ]);

  const sources = Array.from(new Set(leads.map((l) => l.source))).sort();

  return (
    <LeadsWorkspace
      role="employee"
      leads={leads}
      totalCount={totalCount}
      page={page}
      pageSize={pageSize}
      statuses={statuses}
      employees={[]}
      sources={sources}
      timezone={settings.business_timezone}
      celebrateOnWon={settings.ui_preferences?.celebrateOnWon ?? true}
    />
  );
}
