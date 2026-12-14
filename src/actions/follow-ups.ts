"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireActionAuth } from "@/lib/auth/session";
import { canAccessFollowUp, canAccessLead } from "@/lib/permissions/guards";
import {
  cancelFollowUpSchema,
  completeFollowUpSchema,
  createFollowUpSchema,
  updateFollowUpSchema,
} from "@/lib/validations/schemas";
import { recordActivity } from "@/lib/activity/logger";
import type { ActionResult, FollowUp, Lead } from "@/types/database";

function revalidateFollowUpPaths(leadId?: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/follow-ups");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/activity");
  revalidatePath("/employee");
  revalidatePath("/employee/calendar");
  revalidatePath("/employee/follow-ups");
  revalidatePath("/employee/reports");
  revalidatePath("/employee/activity");
  if (leadId) {
    revalidatePath(`/admin/leads/${leadId}`);
    revalidatePath(`/employee/leads/${leadId}`);
  }
}

export async function createFollowUpAction(
  rawInput: unknown
): Promise<ActionResult<FollowUp>> {
  try {
    const ctx = await requireActionAuth();
    const parsed = createFollowUpSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid follow-up payload.",
      };
    }

    const input = parsed.data;
    const supabase = await createClient();

    const { data: lead } = await supabase
      .from("leads")
      .select("id, name, assigned_to, is_archived")
      .eq("id", input.leadId)
      .maybeSingle();

    if (!lead || !canAccessLead(ctx.profile, lead as Lead)) {
      return {
        success: false,
        error: "Forbidden: cannot schedule follow-up on this lead.",
      };
    }

    // Employees must only assign follow-ups to themselves on their assigned leads
    const assigneeId =
      ctx.profile.role === "admin"
        ? input.assignedTo || lead.assigned_to || ctx.userId
        : ctx.userId;

    if (ctx.profile.role !== "admin" && lead.assigned_to !== ctx.userId) {
      return {
        success: false,
        error: "Forbidden: cannot attach follow-ups to unassigned leads.",
      };
    }

    const followUpIso = new Date(input.followUpAt).toISOString();

    const { data: created, error } = await supabase
      .from("follow_ups")
      .insert({
        lead_id: input.leadId,
        assigned_to: assigneeId,
        created_by: ctx.userId,
        title: input.title,
        follow_up_type: input.followUpType,
        message: input.message ?? null,
        follow_up_at: followUpIso,
        status: "Pending",
      })
      .select("*")
      .single();

    if (error || !created) {
      return { success: false, error: "Failed to schedule follow-up." };
    }

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "follow_up_created",
      entityType: "follow_up",
      entityId: created.id,
      leadId: input.leadId,
      summary: `Scheduled ${input.followUpType} follow-up '${input.title}' for '${lead.name}'`,
      newValues: { follow_up_at: followUpIso, follow_up_type: input.followUpType },
    });

    revalidateFollowUpPaths(input.leadId);
    return { success: true, data: created as FollowUp };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create follow-up.",
    };
  }
}

export async function updateFollowUpAction(
  rawInput: unknown
): Promise<ActionResult<FollowUp>> {
  try {
    const ctx = await requireActionAuth();
    const parsed = updateFollowUpSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid follow-up update.",
      };
    }

    const input = parsed.data;
    const supabase = await createClient();

    const { data: existing } = await supabase
      .from("follow_ups")
      .select("*, lead:leads(id, name, assigned_to, is_archived)")
      .eq("id", input.followUpId)
      .maybeSingle();

    if (!existing) {
      return { success: false, error: "Follow-up not found." };
    }

    const leadObj = existing.lead as unknown as Lead | null;
    if (!canAccessFollowUp(ctx.profile, existing as FollowUp, leadObj)) {
      return { success: false, error: "Forbidden: cannot modify this follow-up." };
    }

    const newIso = new Date(input.followUpAt).toISOString();
    const isRescheduled = existing.follow_up_at !== newIso;

    const { data: updated, error } = await supabase
      .from("follow_ups")
      .update({
        title: input.title,
        follow_up_type: input.followUpType,
        follow_up_at: newIso,
        message: input.message ?? null,
      })
      .eq("id", input.followUpId)
      .select("*")
      .single();

    if (error || !updated) {
      return { success: false, error: "Failed to update follow-up." };
    }

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: isRescheduled ? "follow_up_rescheduled" : "follow_up_updated",
      entityType: "follow_up",
      entityId: updated.id,
      leadId: updated.lead_id,
      summary: `${isRescheduled ? "Rescheduled" : "Updated"} follow-up '${updated.title}'`,
      oldValues: {
        follow_up_at: existing.follow_up_at,
        message: existing.message,
      },
      newValues: {
        follow_up_at: updated.follow_up_at,
        message: updated.message,
      },
    });

    revalidateFollowUpPaths(updated.lead_id);
    return { success: true, data: updated as FollowUp };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update follow-up.",
    };
  }
}

export async function completeFollowUpAction(
  rawInput: unknown
): Promise<ActionResult<FollowUp>> {
  try {
    const ctx = await requireActionAuth();
    const parsed = completeFollowUpSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid completion payload.",
      };
    }

    const { followUpId, outcome } = parsed.data;
    const supabase = await createClient();

    const { data: existing } = await supabase
      .from("follow_ups")
      .select("*, lead:leads(id, name, assigned_to, is_archived)")
      .eq("id", followUpId)
      .maybeSingle();

    if (!existing) {
      return { success: false, error: "Follow-up not found." };
    }

    const leadObj = existing.lead as unknown as Lead | null;
    if (!canAccessFollowUp(ctx.profile, existing as FollowUp, leadObj)) {
      return { success: false, error: "Forbidden: cannot complete this follow-up." };
    }

    const nowIso = new Date().toISOString();
    const { data: updated, error } = await supabase
      .from("follow_ups")
      .update({
        status: "Completed",
        completed_at: nowIso,
        outcome: outcome ?? existing.outcome ?? null,
      })
      .eq("id", followUpId)
      .select("*")
      .single();

    if (error || !updated) {
      return { success: false, error: "Failed to complete follow-up." };
    }

    await supabase
      .from("leads")
      .update({ last_contacted_at: nowIso })
      .eq("id", existing.lead_id);

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "follow_up_completed",
      entityType: "follow_up",
      entityId: followUpId,
      leadId: existing.lead_id,
      summary: `Completed follow-up '${existing.title}'`,
      newValues: { status: "Completed", outcome: outcome ?? null },
    });

    revalidateFollowUpPaths(existing.lead_id);
    return { success: true, data: updated as FollowUp };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to complete follow-up.",
    };
  }
}

export async function cancelFollowUpAction(
  rawInput: unknown
): Promise<ActionResult<FollowUp>> {
  try {
    const ctx = await requireActionAuth();
    const parsed = cancelFollowUpSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid cancellation payload.",
      };
    }

    const { followUpId, cancelReason } = parsed.data;
    const supabase = await createClient();

    const { data: existing } = await supabase
      .from("follow_ups")
      .select("*, lead:leads(id, name, assigned_to, is_archived)")
      .eq("id", followUpId)
      .maybeSingle();

    if (!existing) {
      return { success: false, error: "Follow-up not found." };
    }

    const leadObj = existing.lead as unknown as Lead | null;
    if (!canAccessFollowUp(ctx.profile, existing as FollowUp, leadObj)) {
      return { success: false, error: "Forbidden: cannot cancel this follow-up." };
    }

    const nowIso = new Date().toISOString();
    const { data: updated, error } = await supabase
      .from("follow_ups")
      .update({
        status: "Cancelled",
        cancelled_at: nowIso,
        cancel_reason: cancelReason ?? null,
      })
      .eq("id", followUpId)
      .select("*")
      .single();

    if (error || !updated) {
      return { success: false, error: "Failed to cancel follow-up." };
    }

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "follow_up_cancelled",
      entityType: "follow_up",
      entityId: followUpId,
      leadId: existing.lead_id,
      summary: `Cancelled follow-up '${existing.title}'`,
      newValues: { status: "Cancelled", cancel_reason: cancelReason ?? null },
    });

    revalidateFollowUpPaths(existing.lead_id);
    return { success: true, data: updated as FollowUp };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to cancel follow-up.",
    };
  }
}
