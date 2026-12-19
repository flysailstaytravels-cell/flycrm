import { revalidatePath, revalidateTag } from "next/cache";

/**
 * Invalidates cached lead sources and CRM dashboard/list paths after lead changes or sync runs.
 */
export function revalidateLeadPaths(leadId?: string) {
  revalidateTag("lead-sources");
  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/activity");
  revalidatePath("/admin/calendar");
  revalidatePath("/employee");
  revalidatePath("/employee/leads");
  revalidatePath("/employee/reports");
  revalidatePath("/employee/activity");
  revalidatePath("/employee/calendar");
  if (leadId) {
    revalidatePath(`/admin/leads/${leadId}`);
    revalidatePath(`/employee/leads/${leadId}`);
  }
}
