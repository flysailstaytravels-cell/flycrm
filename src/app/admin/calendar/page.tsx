import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAllProfiles,
  getAppSettingsAndStatuses,
  getCalendarLeadOptions,
  getDistinctLeadSources,
  getFollowUpsList,
} from "@/lib/data/queries";
import { FollowUpCalendar } from "@/components/calendar/FollowUpCalendar";

export default async function AdminCalendarPage() {
  const [ctx, supabase] = await Promise.all([
    requirePageAuth("admin"),
    createClient(),
  ]);

  const [{ settings, statuses }, profiles, followUps, leads, sources] =
    await Promise.all([
      getAppSettingsAndStatuses(supabase),
      getAllProfiles(supabase),
      getFollowUpsList(supabase, { role: "admin", userId: ctx.userId }),
      getCalendarLeadOptions(supabase, { role: "admin", userId: ctx.userId }),
      getDistinctLeadSources(),
    ]);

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
