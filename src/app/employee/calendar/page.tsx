import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAppSettingsAndStatuses,
  getCalendarLeadOptions,
  getFollowUpsList,
} from "@/lib/data/queries";
import { FollowUpCalendar } from "@/components/calendar/FollowUpCalendar";

export default async function EmployeeCalendarPage() {
  const [ctx, supabase] = await Promise.all([
    requirePageAuth("employee"),
    createClient(),
  ]);

  const [{ settings, statuses }, followUps, leads] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getFollowUpsList(supabase, { role: "employee", userId: ctx.userId }),
    getCalendarLeadOptions(supabase, { role: "employee", userId: ctx.userId }),
  ]);

  const sources = Array.from(new Set(leads.map((l) => l.source))).sort();

  return (
    <FollowUpCalendar
      role="employee"
      followUps={followUps}
      leads={leads}
      employees={[]}
      statuses={statuses}
      sources={sources}
      timezone={settings.business_timezone}
    />
  );
}
