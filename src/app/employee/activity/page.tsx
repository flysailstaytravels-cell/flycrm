import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getActivityFeed, getAppSettingsAndStatuses } from "@/lib/data/queries";
import { ActivityFeedView } from "@/components/activity/ActivityFeedView";

export default async function EmployeeActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const ctx = await requirePageAuth("employee");
  const params = await searchParams;
  const supabase = await createClient();

  const [{ settings }, logs] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getActivityFeed(supabase, {
      role: "employee",
      userId: ctx.userId,
      actionType: params.action,
    }),
  ]);

  return (
    <ActivityFeedView
      role="employee"
      logs={logs}
      employees={[]}
      timezone={settings.business_timezone}
    />
  );
}
