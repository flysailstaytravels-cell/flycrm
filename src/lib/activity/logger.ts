import type { SupabaseClient } from "@supabase/supabase-js";

const SENSITIVE_KEY_PATTERN = /(password|secret|token|api_key|private_key|service_role)/i;

function sanitizeValues(
  values: Record<string, unknown> | null | undefined
): Record<string, unknown> | null {
  if (!values) return null;
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) continue;
    clean[k] = v;
  }
  return clean;
}

export interface RecordActivityParams {
  supabase: SupabaseClient;
  actorUserId: string | null;
  actionType: string;
  entityType: string;
  entityId: string;
  leadId?: string | null;
  summary: string;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
}

export async function recordActivity({
  supabase,
  actorUserId,
  actionType,
  entityType,
  entityId,
  leadId = null,
  summary,
  oldValues = null,
  newValues = null,
  metadata = null,
}: RecordActivityParams): Promise<void> {
  const { error } = await supabase.from("activity_logs").insert({
    actor_user_id: actorUserId,
    action_type: actionType,
    entity_type: entityType,
    entity_id: entityId,
    lead_id: leadId,
    summary,
    old_values: sanitizeValues(oldValues),
    new_values: sanitizeValues(newValues),
    metadata: sanitizeValues(metadata),
  });

  if (error) {
    // Log error details server-side without throwing secrets or breaking UX
    console.error("Failed to write activity log:", error.message);
  }
}
