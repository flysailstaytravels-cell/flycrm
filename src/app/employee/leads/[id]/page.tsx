import { notFound } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAppSettingsAndStatuses, getLeadDetail } from "@/lib/data/queries";
import { LeadDetailView } from "@/components/leads/LeadDetailView";

export default async function EmployeeLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePageAuth("employee");
  const { id } = await params;
  const supabase = await createClient();

  const [{ settings, statuses }, detail] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getLeadDetail(supabase, {
      role: "employee",
      userId: ctx.userId,
      leadId: id,
    }),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <LeadDetailView
      role="employee"
      currentUserId={ctx.userId}
      lead={detail.lead}
      followUps={detail.followUps}
      notes={detail.notes}
      statusHistory={detail.statusHistory}
      activityLogs={detail.activityLogs}
      statuses={statuses}
      employees={[]}
      timezone={settings.business_timezone}
      celebrateOnWon={settings.ui_preferences?.celebrateOnWon ?? true}
    />
  );
}
