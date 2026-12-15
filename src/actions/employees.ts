"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import {
  createAdminClient,
  createClient,
  hasSupabaseSecretKey,
} from "@/lib/supabase/server";
import { requireActionAuth } from "@/lib/auth/session";
import { canManageEmployees } from "@/lib/permissions/guards";
import { createEmployeeSchema } from "@/lib/validations/schemas";
import { recordActivity } from "@/lib/activity/logger";
import type { ActionResult, Profile } from "@/types/database";

export async function createEmployeeAction(
  rawInput: unknown
): Promise<ActionResult<Profile>> {
  try {
    const ctx = await requireActionAuth("admin");
    if (!canManageEmployees(ctx.profile)) {
      return { success: false, error: "Forbidden: only admins can add employees." };
    }

    const parsed = createEmployeeSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid employee data.",
      };
    }

    const input = parsed.data;
    if (!hasSupabaseSecretKey()) {
      return {
        success: false,
        error:
          "SUPABASE_SECRET_KEY is required on the server to provision new user accounts.",
      };
    }

    const supabaseAdmin = createAdminClient();
    const { data: authCreated, error: authErr } =
      await supabaseAdmin.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
        user_metadata: { full_name: input.fullName },
      });

    if (authErr || !authCreated.user) {
      return {
        success: false,
        error: authErr?.message ?? "Failed to create auth account.",
      };
    }

    const { data: profile, error: profileErr } = await supabaseAdmin
      .from("profiles")
      .upsert(
        {
          id: authCreated.user.id,
          full_name: input.fullName,
          email: input.email,
          phone: input.phone ?? null,
          role: input.role,
          is_active: true,
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    if (profileErr || !profile) {
      return {
        success: false,
        error: "Auth account created, but profile update failed.",
      };
    }

    const supabase = await createClient();
    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "employee_created",
      entityType: "profile",
      entityId: profile.id,
      summary: `Added ${input.role} account for '${input.fullName}' (${input.email})`,
      newValues: { role: input.role, is_active: true },
    });

    revalidateTag("profiles");
    revalidatePath("/admin/employees");
    revalidatePath("/admin/leads");
    return { success: true, data: profile as Profile };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create employee.",
    };
  }
}

export async function toggleEmployeeActiveAction(
  employeeId: string,
  isActive: boolean
): Promise<ActionResult<null>> {
  try {
    const ctx = await requireActionAuth("admin");
    if (!canManageEmployees(ctx.profile)) {
      return { success: false, error: "Forbidden." };
    }
    if (employeeId === ctx.userId && !isActive) {
      return {
        success: false,
        error: "You cannot deactivate your own admin account.",
      };
    }

    const supabase = await createClient();
    const { data: target } = await supabase
      .from("profiles")
      .select("id, full_name, is_active")
      .eq("id", employeeId)
      .maybeSingle();

    if (!target) {
      return { success: false, error: "Employee not found." };
    }

    const { error } = await supabase
      .from("profiles")
      .update({ is_active: isActive })
      .eq("id", employeeId);

    if (error) {
      return { success: false, error: "Failed to update employee status." };
    }

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: isActive ? "employee_reactivated" : "employee_deactivated",
      entityType: "profile",
      entityId: employeeId,
      summary: `${isActive ? "Reactivated" : "Deactivated"} employee '${target.full_name}'`,
      oldValues: { is_active: target.is_active },
      newValues: { is_active: isActive },
    });

    revalidateTag(`profile-${employeeId}`);
    revalidateTag("profiles");
    revalidatePath("/admin/employees");
    revalidatePath(`/admin/employees/${employeeId}`);
    return { success: true, data: null };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update employee.",
    };
  }
}
