import { notFound } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAllProfiles,
  getAppSettingsAndStatuses,
  getLeadDetail,
} from "@/lib/data/queries";
import { LeadDetailView } from "@/components/leads/LeadDetailView";

export default async function AdminLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePageAuth("admin");
  const { id } = await params;
  const supabase = await createClient();

  const [{ settings, statuses }, profiles, detail] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getAllProfiles(supabase),
    getLeadDetail(supabase, { role: "admin", userId: ctx.userId, leadId: id }),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <LeadDetailView
      role="admin"
      currentUserId={ctx.userId}
      lead={detail.lead}
      followUps={detail.followUps}
      notes={detail.notes}
      statusHistory={detail.statusHistory}
      activityLogs={detail.activityLogs}
      statuses={statuses}
      employees={profiles}
      timezone={settings.business_timezone}
      celebrateOnWon={settings.ui_preferences?.celebrateOnWon ?? true}
    />
  );
}
