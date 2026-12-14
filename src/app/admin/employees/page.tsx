import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAllProfiles,
  getAppSettingsAndStatuses,
  getFollowUpsList,
  getLeadsForAnalytics,
} from "@/lib/data/queries";
import { buildEmployeePerformance } from "@/lib/reports/metrics";
import { EmployeesManager } from "@/components/employees/EmployeesManager";

export default async function AdminEmployeesPage() {
  const [ctx, supabase] = await Promise.all([
    requirePageAuth("admin"),
    createClient(),
  ]);

  const [{ statuses }, profiles, followUps, leads] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getAllProfiles(supabase),
    getFollowUpsList(supabase, { role: "admin", userId: ctx.userId }),
    getLeadsForAnalytics(supabase, { role: "admin", userId: ctx.userId }),
  ]);

  const performanceRows = buildEmployeePerformance(
    profiles,
    leads,
    followUps,
    statuses
  );

  return (
    <EmployeesManager
      profiles={profiles}
      performanceRows={performanceRows}
      currentAdminId={ctx.userId}
    />
  );
}
