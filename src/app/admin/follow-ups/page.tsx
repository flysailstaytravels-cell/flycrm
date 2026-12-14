import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAppSettingsAndStatuses, getFollowUpsList } from "@/lib/data/queries";
import { FollowUpsWorkspace } from "@/components/follow-ups/FollowUpsWorkspace";

export default async function AdminFollowUpsPage() {
  const ctx = await requirePageAuth("admin");
  const supabase = await createClient();

  const [{ settings, statuses }, followUps] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getFollowUpsList(supabase, { role: "admin", userId: ctx.userId }),
  ]);

  return (
    <FollowUpsWorkspace
      role="admin"
      followUps={followUps}
      statuses={statuses}
      timezone={settings.business_timezone}
    />
  );
}
