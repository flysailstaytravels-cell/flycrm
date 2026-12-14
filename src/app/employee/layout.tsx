import React from "react";
import { requirePageAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAppSettingsAndStatuses } from "@/lib/data/queries";
import { DashboardShell } from "@/components/layout/DashboardShell";

export const dynamic = "force-dynamic";

export default async function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requirePageAuth("employee");
  const supabase = await createClient();
  const { settings } = await getAppSettingsAndStatuses(supabase);

  return (
    <DashboardShell profile={ctx.profile} businessName={settings.business_name}>
      {children}
    </DashboardShell>
  );
}
