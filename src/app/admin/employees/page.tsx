import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAllProfiles,
  getAppSettingsAndStatuses,
  getFollowUpsList,
} from "@/lib/data/queries";
import { buildEmployeePerformance } from "@/lib/reports/metrics";
import { EmployeesManager } from "@/components/employees/EmployeesManager";
import type { Lead } from "@/types/database";

export default async function AdminEmployeesPage() {
  const ctx = await requirePageAuth("admin");
  const supabase = await createClient();

  const [{ statuses }, profiles, followUps, { data: leadRows }] = await Promise.all([
    getAppSettingsAndStatuses(supabase),
    getAllProfiles(supabase),
    getFollowUpsList(supabase, { role: "admin", userId: ctx.userId }),
    supabase.from("leads").select("*").eq("is_archived", false),
  ]);

  const performanceRows = buildEmployeePerformance(
    profiles,
    (leadRows as Lead[]) ?? [],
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
