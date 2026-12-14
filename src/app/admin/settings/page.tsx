import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAppSettingsAndStatuses } from "@/lib/data/queries";
import { SettingsManager } from "@/components/settings/SettingsManager";

export default async function AdminSettingsPage() {
  await requirePageAuth("admin");
  const supabase = await createClient();
  const { settings, statuses } = await getAppSettingsAndStatuses(supabase);

  return <SettingsManager settings={settings} statuses={statuses} />;
}
