"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireActionAuth } from "@/lib/auth/session";
import { canManageSettings } from "@/lib/permissions/guards";
import {
  appSettingsSchema,
  leadStatusConfigSchema,
} from "@/lib/validations/schemas";
import { recordActivity } from "@/lib/activity/logger";
import type { ActionResult, AppSettings, LeadStatusConfig } from "@/types/database";

export async function saveAppSettingsAction(
  rawInput: unknown
): Promise<ActionResult<AppSettings>> {
  try {
    const ctx = await requireActionAuth("admin");
    if (!canManageSettings(ctx.profile)) {
      return { success: false, error: "Forbidden." };
    }

    const parsed = appSettingsSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid settings input.",
      };
    }

    const input = parsed.data;
    const supabase = await createClient();

    const { data: existing } = await supabase
      .from("app_settings")
      .select("id")
      .limit(1)
      .maybeSingle();

    const payload = {
      business_name: input.businessName,
      business_timezone: input.businessTimezone,
      follow_up_defaults: { defaultType: input.defaultFollowUpType },
      ui_preferences: { celebrateOnWon: input.celebrateOnWon },
      updated_by: ctx.userId,
    };

    const { data, error } = existing
      ? await supabase
          .from("app_settings")
          .update(payload)
          .eq("id", existing.id)
          .select("*")
          .single()
      : await supabase.from("app_settings").insert(payload).select("*").single();

    if (error || !data) {
      return { success: false, error: "Failed to save settings." };
    }

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "settings_updated",
      entityType: "app_settings",
      entityId: data.id,
      summary: `Updated CRM settings (timezone: ${input.businessTimezone})`,
    });

    revalidateTag("crm-config");
    revalidatePath("/admin");
    revalidatePath("/admin/settings");
    revalidatePath("/employee");
    return { success: true, data: data as AppSettings };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save settings.",
    };
  }
}

export async function saveLeadStatusConfigAction(
  rawInput: unknown
): Promise<ActionResult<LeadStatusConfig>> {
  try {
    const ctx = await requireActionAuth("admin");
    if (!canManageSettings(ctx.profile)) {
      return { success: false, error: "Forbidden." };
    }

    const parsed = leadStatusConfigSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid status configuration.",
      };
    }

    const input = parsed.data;
    const slug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

    const supabase = await createClient();
    const payload = {
      name: input.name,
      slug,
      color: input.color,
      sort_order: input.sortOrder,
      is_won: input.isWon,
      is_lost: input.isLost,
      is_active: input.isActive,
    };

    const { data, error } = input.id
      ? await supabase
          .from("lead_statuses")
          .update(payload)
          .eq("id", input.id)
          .select("*")
          .single()
      : await supabase.from("lead_statuses").insert(payload).select("*").single();

    if (error || !data) {
      return {
        success: false,
        error: error?.message ?? "Failed to save lead status.",
      };
    }

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "lead_status_configured",
      entityType: "lead_status",
      entityId: data.id,
      summary: `Configured lead status '${data.name}'`,
    });

    revalidateTag("crm-config");
    revalidatePath("/admin/settings");
    revalidatePath("/admin/leads");
    revalidatePath("/employee/leads");
    return { success: true, data: data as LeadStatusConfig };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save lead status.",
    };
  }
}
