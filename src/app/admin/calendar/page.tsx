import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAllProfiles,
  getAppSettingsAndStatuses,
  getFollowUpsList,
  getLeadsList,
} from "@/lib/data/queries";
import { FollowUpCalendar } from "@/components/calendar/FollowUpCalendar";

export default async function AdminCalendarPage() {
  const ctx = await requirePageAuth("admin");
  const supabase = await createClient();

  const [{ settings, statuses }, profiles, followUps, { leads }] =
    await Promise.all([
      getAppSettingsAndStatuses(supabase),
      getAllProfiles(supabase),
      getFollowUpsList(supabase, { role: "admin", userId: ctx.userId }),
      getLeadsList(supabase, { role: "admin", userId: ctx.userId, pageSize: 100 }),
    ]);

  const sources = Array.from(new Set(leads.map((l) => l.source))).sort();

  return (
    <FollowUpCalendar
      role="admin"
      followUps={followUps}
      leads={leads}
      employees={profiles}
      statuses={statuses}
      sources={sources}
      timezone={settings.business_timezone}
    />
  );
}
