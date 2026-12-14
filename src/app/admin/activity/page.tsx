import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getActivityFeed,
  getAllProfiles,
  getAppSettingsAndStatuses,
} from "@/lib/data/queries";
import { ActivityFeedView } from "@/components/activity/ActivityFeedView";

export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const ctx = await requirePageAuth("admin");
  const params = await searchParams;
  const supabase = await createClient();

  const [{ settings }, profiles, logs] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getAllProfiles(supabase),
    getActivityFeed(supabase, {
      role: "admin",
      userId: ctx.userId,
      employeeId: params.employee,
      actionType: params.action,
    }),
  ]);

  return (
    <ActivityFeedView
      role="admin"
      logs={logs}
      employees={profiles}
      timezone={settings.business_timezone}
    />
  );
}
