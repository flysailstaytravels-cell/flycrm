"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import {
  createAdminClient,
  createClient,
  hasSupabaseSecretKey,
} from "@/lib/supabase/server";
import { requireActionAuth } from "@/lib/auth/session";
import {
  assertPermittedLeadPayload,
  canAccessLead,
  canArchiveOrDeleteLead,
  canAssignLead,
  canCreateLead,
} from "@/lib/permissions/guards";
import {
  assignLeadSchema,
  bulkStatusUpdateSchema,
  changeLeadStatusSchema,
  createLeadSchema,
  createNoteSchema,
  updateLeadSchema,
} from "@/lib/validations/schemas";
import {
  executeGoogleSheetSync,
  type SyncRunSummary,
} from "@/lib/google-sheets/sync";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { normalizePhone } from "@/lib/utils/normalize";
import { recordActivity } from "@/lib/activity/logger";
import type {
  ActionResult,
  GoogleSheetIntegration,
  Lead,
} from "@/types/database";

function revalidateLeadPaths(leadId?: string) {
  revalidateTag("lead-sources");
  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/activity");
  revalidatePath("/employee");
  revalidatePath("/employee/leads");
  revalidatePath("/employee/reports");
  revalidatePath("/employee/activity");
  if (leadId) {
    revalidatePath(`/admin/leads/${leadId}`);
    revalidatePath(`/employee/leads/${leadId}`);
  }
}

export async function createLeadAction(
  rawInput: unknown
): Promise<ActionResult<Lead>> {
  try {
    const ctx = await requireActionAuth("admin");
    if (!canCreateLead(ctx.profile)) {
      return { success: false, error: "Forbidden: only admins can create leads." };
    }

    const parsed = createLeadSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid lead data.",
      };
    }

    const input = parsed.data;
    const supabase = await createClient();

    // Validate status exists & is active
    const { data: statusConfig } = await supabase
      .from("lead_statuses")
      .select("name, is_won, is_lost")
      .eq("name", input.status)
      .eq("is_active", true)
      .maybeSingle();

    if (!statusConfig) {
      return { success: false, error: "Invalid or inactive lead status." };
    }

    // If assigned_to is provided, verify assignee exists and is active
    let assignedStatus = input.status;
    if (input.assigned_to) {
      const { data: assignee } = await supabase
        .from("profiles")
        .select("id, is_active")
        .eq("id", input.assigned_to)
        .maybeSingle();
      if (!assignee || !assignee.is_active) {
        return { success: false, error: "Selected employee is not active." };
      }
      if (assignedStatus === "New") {
        assignedStatus = "Assigned";
      }
    }

    const nowIso = new Date().toISOString();
    const isClosed = statusConfig.is_won || statusConfig.is_lost;

    const { data: createdLead, error } = await supabase
      .from("leads")
      .insert({
        name: input.name,
        phone: input.phone,
        normalized_phone: normalizePhone(input.phone),
        email: input.email ?? null,
        company: input.company ?? null,
        source: input.source,
        campaign: input.campaign ?? null,
        platform: input.platform ?? null,
        message: input.message ?? null,
        status: assignedStatus,
        assigned_to: input.assigned_to ?? null,
        assigned_at: input.assigned_to ? nowIso : null,
        closed_at: isClosed ? nowIso : null,
        notes: input.notes ?? null,
      })
      .select("*")
      .single();

    if (error || !createdLead) {
      return { success: false, error: "Failed to create lead." };
    }

    await supabase.from("lead_status_history").insert({
      lead_id: createdLead.id,
      changed_by: ctx.userId,
      old_status: null,
      new_status: assignedStatus,
      note: "Lead created manually",
    });

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "lead_created",
      entityType: "lead",
      entityId: createdLead.id,
      leadId: createdLead.id,
      summary: `Created lead '${createdLead.name}'`,
      newValues: { status: assignedStatus, assigned_to: createdLead.assigned_to },
    });

    revalidateLeadPaths(createdLead.id);
    return { success: true, data: createdLead as Lead };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create lead.",
    };
  }
}

export async function updateLeadAction(
  rawInput: unknown
): Promise<ActionResult<Lead>> {
  try {
    const ctx = await requireActionAuth();

    if (rawInput && typeof rawInput === "object") {
      assertPermittedLeadPayload(
        ctx.profile,
        rawInput as Record<string, unknown>
      );
    }

    const parsed = updateLeadSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid lead update payload.",
      };
    }

    const input = parsed.data;
    const supabase = await createClient();

    const { data: existing, error: fetchErr } = await supabase
      .from("leads")
      .select("*")
      .eq("id", input.leadId)
      .maybeSingle();

    if (fetchErr || !existing) {
      return { success: false, error: "Lead not found or inaccessible." };
    }

    if (!canAccessLead(ctx.profile, existing as Lead)) {
      return { success: false, error: "Forbidden: you cannot edit this lead." };
    }

    const { data: updated, error: updateErr } = await supabase
      .from("leads")
      .update({
        name: input.name,
        phone: input.phone,
        normalized_phone: normalizePhone(input.phone),
        email: input.email ?? null,
        company: input.company ?? null,
        campaign: input.campaign ?? null,
        platform: input.platform ?? null,
        message: input.message ?? null,
        notes: input.notes ?? null,
      })
      .eq("id", input.leadId)
      .select("*")
      .single();

    if (updateErr || !updated) {
      return { success: false, error: "Could not update lead." };
    }

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "lead_updated",
      entityType: "lead",
      entityId: updated.id,
      leadId: updated.id,
      summary: `Updated details for '${updated.name}'`,
      oldValues: {
        name: existing.name,
        phone: existing.phone,
        email: existing.email,
        company: existing.company,
      },
      newValues: {
        name: updated.name,
        phone: updated.phone,
        email: updated.email,
        company: updated.company,
      },
    });

    revalidateLeadPaths(updated.id);
    return { success: true, data: updated as Lead };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update lead.",
    };
  }
}

export async function assignLeadsAction(
  rawInput: unknown
): Promise<ActionResult<{ updatedCount: number }>> {
  try {
    const ctx = await requireActionAuth("admin");
    if (!canAssignLead(ctx.profile)) {
      return { success: false, error: "Forbidden: only admins can assign leads." };
    }

    const parsed = assignLeadSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid assignment payload.",
      };
    }

    const { leadIds, assignedTo } = parsed.data;
    const supabase = await createClient();

    let assigneeName = "Unassigned";
    if (assignedTo) {
      const { data: emp } = await supabase
        .from("profiles")
        .select("id, full_name, is_active")
        .eq("id", assignedTo)
        .maybeSingle();
      if (!emp || !emp.is_active) {
        return { success: false, error: "Target employee is not active." };
      }
      assigneeName = emp.full_name;
    }

    const { data: currentLeads } = await supabase
      .from("leads")
      .select("id, name, status, assigned_to")
      .in("id", leadIds);

    if (!currentLeads || currentLeads.length === 0) {
      return { success: false, error: "No matching leads found." };
    }

    const nowIso = new Date().toISOString();
    let updatedCount = 0;

    for (const lead of currentLeads) {
      const nextStatus =
        assignedTo && lead.status === "New" ? "Assigned" : lead.status;
      const { error } = await supabase
        .from("leads")
        .update({
          assigned_to: assignedTo,
          assigned_at: assignedTo ? nowIso : null,
          status: nextStatus,
        })
        .eq("id", lead.id);

      if (!error) {
        updatedCount += 1;
        if (nextStatus !== lead.status) {
          await supabase.from("lead_status_history").insert({
            lead_id: lead.id,
            changed_by: ctx.userId,
            old_status: lead.status,
            new_status: nextStatus,
            note: `Assigned to ${assigneeName}`,
          });
        }
        await recordActivity({
          supabase,
          actorUserId: ctx.userId,
          actionType: lead.assigned_to ? "lead_reassigned" : "lead_assigned",
          entityType: "lead",
          entityId: lead.id,
          leadId: lead.id,
          summary: assignedTo
            ? `Assigned '${lead.name}' to ${assigneeName}`
            : `Unassigned '${lead.name}'`,
          oldValues: { assigned_to: lead.assigned_to },
          newValues: { assigned_to: assignedTo },
        });
      }
    }

    revalidateLeadPaths();
    return { success: true, data: { updatedCount } };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to assign leads.",
    };
  }
}

export async function changeLeadStatusAction(
  rawInput: unknown
): Promise<ActionResult<{ lead: Lead; celebrateWon: boolean }>> {
  try {
    const ctx = await requireActionAuth();
    const parsed = changeLeadStatusSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid status update.",
      };
    }

    const { leadId, newStatus, closedReason, note } = parsed.data;
    const supabase = await createClient();

    const [{ data: existing }, { data: targetStatus }, { data: oldStatusConfig }] =
      await Promise.all([
        supabase.from("leads").select("*").eq("id", leadId).maybeSingle(),
        supabase
          .from("lead_statuses")
          .select("*")
          .eq("name", newStatus)
          .eq("is_active", true)
          .maybeSingle(),
        supabase.from("lead_statuses").select("name, is_won, is_lost"),
      ]);

    if (!existing) {
      return { success: false, error: "Lead not found or inaccessible." };
    }
    if (!canAccessLead(ctx.profile, existing as Lead)) {
      return { success: false, error: "Forbidden: cannot modify this lead." };
    }
    if (!targetStatus) {
      return { success: false, error: "Selected status is invalid or inactive." };
    }

    if (existing.status === newStatus) {
      return {
        success: true,
        data: { lead: existing as Lead, celebrateWon: false },
      };
    }

    const oldStatusMeta = (oldStatusConfig ?? []).find(
      (s) => s.name === existing.status
    );
    const wasWon = Boolean(oldStatusMeta?.is_won);
    const nowWon = Boolean(targetStatus.is_won);
    const nowClosed = Boolean(targetStatus.is_won || targetStatus.is_lost);
    const nowIso = new Date().toISOString();

    const updatePayload: Record<string, unknown> = {
      status: newStatus,
      last_contacted_at:
        newStatus !== "New" && !existing.last_contacted_at
          ? nowIso
          : existing.last_contacted_at,
    };

    if (nowClosed) {
      updatePayload.closed_at = nowIso;
      updatePayload.closed_reason = closedReason ?? existing.closed_reason ?? null;
    } else {
      // Lead reopened: clear current closed state while keeping history immutable
      updatePayload.closed_at = null;
      updatePayload.closed_reason = null;
    }

    const { data: updated, error: updateErr } = await supabase
      .from("leads")
      .update(updatePayload)
      .eq("id", leadId)
      .select("*")
      .single();

    if (updateErr || !updated) {
      return { success: false, error: "Failed to update lead status." };
    }

    await supabase.from("lead_status_history").insert({
      lead_id: leadId,
      changed_by: ctx.userId,
      old_status: existing.status,
      new_status: newStatus,
      note: note ?? closedReason ?? null,
    });

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: nowWon ? "lead_won" : targetStatus.is_lost ? "lead_lost" : "status_changed",
      entityType: "lead",
      entityId: leadId,
      leadId,
      summary: `Changed '${existing.name}' status from '${existing.status}' to '${newStatus}'`,
      oldValues: { status: existing.status },
      newValues: { status: newStatus, closed_reason: closedReason ?? null },
    });

    revalidateLeadPaths(leadId);

    // Trigger celebration ONLY on an actual transition into Won after DB save succeeds
    const celebrateWon = !wasWon && nowWon;
    return {
      success: true,
      data: { lead: updated as Lead, celebrateWon },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to change lead status.",
    };
  }
}

export async function bulkUpdateLeadStatusAction(
  rawInput: unknown
): Promise<ActionResult<{ updatedCount: number }>> {
  try {
    const ctx = await requireActionAuth("admin");
    const parsed = bulkStatusUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid bulk status payload.",
      };
    }

    const { leadIds, newStatus } = parsed.data;
    let updatedCount = 0;

    for (const leadId of leadIds) {
      const res = await changeLeadStatusAction({ leadId, newStatus });
      if (res.success) updatedCount += 1;
    }

    await recordActivity({
      supabase: await createClient(),
      actorUserId: ctx.userId,
      actionType: "bulk_status_updated",
      entityType: "lead",
      entityId: leadIds[0],
      summary: `Bulk updated ${updatedCount} lead(s) to '${newStatus}'`,
      newValues: { leadIds, newStatus },
    });

    revalidateLeadPaths();
    return { success: true, data: { updatedCount } };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Bulk update failed.",
    };
  }
}

export async function archiveLeadAction(
  leadId: string
): Promise<ActionResult<null>> {
  try {
    const ctx = await requireActionAuth("admin");
    if (!canArchiveOrDeleteLead(ctx.profile)) {
      return { success: false, error: "Forbidden: only admins can archive leads." };
    }

    const supabase = await createClient();
    const { data: lead } = await supabase
      .from("leads")
      .select("id, name")
      .eq("id", leadId)
      .maybeSingle();

    if (!lead) {
      return { success: false, error: "Lead not found." };
    }

    const { error } = await supabase
      .from("leads")
      .update({
        is_archived: true,
        archived_at: new Date().toISOString(),
      })
      .eq("id", leadId);

    if (error) {
      return { success: false, error: "Failed to archive lead." };
    }

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "lead_archived",
      entityType: "lead",
      entityId: leadId,
      leadId,
      summary: `Archived lead '${lead.name}'`,
    });

    revalidateLeadPaths(leadId);
    return { success: true, data: null };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to archive lead.",
    };
  }
}

export async function restoreLeadAction(
  leadId: string
): Promise<ActionResult<null>> {
  try {
    const ctx = await requireActionAuth("admin");
    const supabase = await createClient();

    const { data: lead } = await supabase
      .from("leads")
      .select("id, name")
      .eq("id", leadId)
      .maybeSingle();

    if (!lead) return { success: false, error: "Lead not found." };

    const { error } = await supabase
      .from("leads")
      .update({ is_archived: false, archived_at: null })
      .eq("id", leadId);

    if (error) return { success: false, error: "Failed to restore lead." };

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "lead_restored",
      entityType: "lead",
      entityId: leadId,
      leadId,
      summary: `Restored archived lead '${lead.name}'`,
    });

    revalidateLeadPaths(leadId);
    return { success: true, data: null };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to restore lead.",
    };
  }
}

export async function addLeadNoteAction(
  rawInput: unknown
): Promise<ActionResult<null>> {
  try {
    const ctx = await requireActionAuth();
    const parsed = createNoteSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid note payload.",
      };
    }

    const input = parsed.data;
    const supabase = await createClient();

    const { data: lead } = await supabase
      .from("leads")
      .select("id, name, assigned_to, is_archived, last_contacted_at")
      .eq("id", input.leadId)
      .maybeSingle();

    if (!lead || !canAccessLead(ctx.profile, lead as Lead)) {
      return { success: false, error: "Forbidden: cannot add note to this lead." };
    }

    const { data: insertedNote, error } = await supabase
      .from("lead_notes")
      .insert({
        lead_id: input.leadId,
        created_by: ctx.userId,
        body: input.body,
        note_type: input.noteType,
        follow_up_type: input.followUpType ?? null,
        outcome: input.outcome ?? null,
        is_sent_externally: false, // V1 notes are internal CRM logs only
      })
      .select("id")
      .single();

    if (error || !insertedNote) {
      return { success: false, error: "Failed to save note." };
    }

    if (input.noteType === "call_note" || input.noteType === "logged_message") {
      await supabase
        .from("leads")
        .update({ last_contacted_at: new Date().toISOString() })
        .eq("id", input.leadId);
    }

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "note_added",
      entityType: "lead_note",
      entityId: insertedNote.id,
      leadId: input.leadId,
      summary: `Added CRM note on '${lead.name}'`,
      newValues: { note_type: input.noteType, outcome: input.outcome ?? null },
    });

    revalidateLeadPaths(input.leadId);
    return { success: true, data: null };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save note.",
    };
  }
}

export async function softDeleteLeadNoteAction(
  noteId: string
): Promise<ActionResult<null>> {
  try {
    const ctx = await requireActionAuth();
    const supabase = await createClient();

    const { data: note } = await supabase
      .from("lead_notes")
      .select("id, lead_id, created_by")
      .eq("id", noteId)
      .maybeSingle();

    if (!note) return { success: false, error: "Note not found." };

    if (ctx.profile.role !== "admin" && note.created_by !== ctx.userId) {
      return { success: false, error: "Forbidden: you can only remove your own notes." };
    }

    const { error } = await supabase
      .from("lead_notes")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", noteId);

    if (error) return { success: false, error: "Failed to remove note." };

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "note_soft_deleted",
      entityType: "lead_note",
      entityId: noteId,
      leadId: note.lead_id,
      summary: "Removed a CRM note (soft deleted)",
    });

    revalidateLeadPaths(note.lead_id);
    return { success: true, data: null };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to remove note.",
    };
  }
}

export async function syncLeadsFromBackendAction(): Promise<
  ActionResult<SyncRunSummary>
> {
  try {
    const ctx = await requireActionAuth("admin");
    const rate = checkRateLimit(`admin-sync:${ctx.userId}`, 6, 60_000);
    if (!rate.allowed) {
      return {
        success: false,
        error: `Please wait ${rate.retryAfterSeconds}s before syncing again.`,
      };
    }

    const supabase = await createClient();
    const writer = hasSupabaseSecretKey() ? createAdminClient() : supabase;

    let { data: integration } = await writer
      .from("google_sheet_integrations")
      .select("*")
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!integration && process.env.GOOGLE_SHEET_CSV_URL) {
      const { data: created } = await writer
        .from("google_sheet_integrations")
        .insert({
          name: "Primary Lead Sheet",
          sheet_url: process.env.GOOGLE_SHEET_CSV_URL,
          sheet_tab: "Sheet1",
          column_mapping: {
            external_id: "id",
            name: "full_name",
            phone: "phone_number",
            email: "email",
            campaign: "campaign_name",
            platform: "platform",
            message: "ad_name",
            created_at: "created_time",
          },
          is_active: true,
        })
        .select("*")
        .single();
      integration = created;
    }

    if (!integration) {
      return {
        success: false,
        error:
          "No active backend Google Sheet configuration found. Configure GOOGLE_SHEET_CSV_URL on the server.",
      };
    }

    const summary = await executeGoogleSheetSync(
      writer,
      integration as GoogleSheetIntegration,
      ctx.userId
    );

    revalidateLeadPaths();
    return {
      success: summary.status !== "failed",
      data: summary,
      error:
        summary.status === "failed"
          ? summary.errorSummary ?? "Lead sync failed."
          : undefined,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to sync leads.",
    };
  }
}

export async function getLeadRawDetailsAction(
  leadId: string
): Promise<ActionResult<Record<string, unknown> | null>> {
  try {
    const ctx = await requireActionAuth();
    const supabase = await createClient();
    const { data: lead, error } = await supabase
      .from("leads")
      .select("id, assigned_to, is_archived, raw_source_data")
      .eq("id", leadId)
      .maybeSingle();

    if (error || !lead) {
      return { success: false, error: "Lead not found." };
    }

    if (
      !canAccessLead(ctx.profile, {
        assigned_to: lead.assigned_to as string | null,
        is_archived: lead.is_archived as boolean,
      })
    ) {
      return { success: false, error: "Forbidden." };
    }

    return {
      success: true,
      data: (lead.raw_source_data as Record<string, unknown> | null) ?? null,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Could not load details.",
    };
  }
}
