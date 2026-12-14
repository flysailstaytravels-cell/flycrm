import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAppSettingsAndStatuses, getFollowUpsList } from "@/lib/data/queries";
import { FollowUpsWorkspace } from "@/components/follow-ups/FollowUpsWorkspace";

export default async function EmployeeFollowUpsPage() {
  const ctx = await requirePageAuth("employee");
  const supabase = await createClient();

  const [{ settings, statuses }, followUps] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getFollowUpsList(supabase, { role: "employee", userId: ctx.userId }),
  ]);

  return (
    <FollowUpsWorkspace
      role="employee"
      followUps={followUps}
      statuses={statuses}
      timezone={settings.business_timezone}
    />
  );
}
