import type { FollowUp, Lead, Profile } from "@/types/database";

export class AuthorizationError extends Error {
  status: number;
  constructor(message = "Forbidden: insufficient permissions", status = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export function isActiveAdmin(profile: Pick<Profile, "role" | "is_active"> | null | undefined): boolean {
  return Boolean(profile && profile.is_active && profile.role === "admin");
}

export function isActiveUser(profile: Pick<Profile, "is_active"> | null | undefined): boolean {
  return Boolean(profile && profile.is_active);
}

export function canAccessLead(
  actor: Pick<Profile, "id" | "role" | "is_active">,
  lead: Pick<Lead, "assigned_to" | "is_archived">
): boolean {
  if (!actor.is_active) return false;
  if (actor.role === "admin") return true;
  return lead.assigned_to === actor.id && !lead.is_archived;
}

export function canEditLead(
  actor: Pick<Profile, "id" | "role" | "is_active">,
  lead: Pick<Lead, "assigned_to" | "is_archived">
): boolean {
  return canAccessLead(actor, lead);
}

export function canAssignLead(actor: Pick<Profile, "role" | "is_active">): boolean {
  return isActiveAdmin(actor);
}

export function canArchiveOrDeleteLead(actor: Pick<Profile, "role" | "is_active">): boolean {
  return isActiveAdmin(actor);
}

export function canCreateLead(actor: Pick<Profile, "role" | "is_active">): boolean {
  return isActiveAdmin(actor);
}

export function canManageEmployees(actor: Pick<Profile, "role" | "is_active">): boolean {
  return isActiveAdmin(actor);
}

export function canManageIntegrations(actor: Pick<Profile, "role" | "is_active">): boolean {
  return isActiveAdmin(actor);
}

export function canManageSettings(actor: Pick<Profile, "role" | "is_active">): boolean {
  return isActiveAdmin(actor);
}

export function canAccessFollowUp(
  actor: Pick<Profile, "id" | "role" | "is_active">,
  followUp: Pick<FollowUp, "assigned_to">,
  lead?: Pick<Lead, "assigned_to" | "is_archived"> | null
): boolean {
  if (!actor.is_active) return false;
  if (actor.role === "admin") return true;
  if (followUp.assigned_to !== actor.id) return false;
  if (lead) {
    return lead.assigned_to === actor.id && !lead.is_archived;
  }
  return true;
}

export function canCancelFollowUp(
  actor: Pick<Profile, "id" | "role" | "is_active">,
  followUp: Pick<FollowUp, "assigned_to">,
  lead?: Pick<Lead, "assigned_to" | "is_archived"> | null
): boolean {
  return canAccessFollowUp(actor, followUp, lead);
}

export function canViewAllActivityLogs(actor: Pick<Profile, "role" | "is_active">): boolean {
  return isActiveAdmin(actor);
}

export function canViewAllReports(actor: Pick<Profile, "role" | "is_active">): boolean {
  return isActiveAdmin(actor);
}

const EMPLOYEE_FORBIDDEN_LEAD_KEYS = new Set([
  "assigned_to",
  "assigned_at",
  "is_archived",
  "archived_at",
  "external_id",
  "source",
  "raw_source_data",
  "sheet_row_number",
]);

/**
 * Validates that an employee update payload does not attempt to modify
 * admin-only fields such as assigned_to, is_archived, or import metadata.
 */
export function assertPermittedLeadPayload(
  actor: Pick<Profile, "role" | "is_active">,
  payload: Record<string, unknown>
): void {
  if (!actor.is_active) {
    throw new AuthorizationError("Account is disabled", 403);
  }
  if (actor.role === "admin") return;

  for (const key of Object.keys(payload)) {
    if (EMPLOYEE_FORBIDDEN_LEAD_KEYS.has(key)) {
      throw new AuthorizationError(`Forbidden: employees cannot modify '${key}'`, 403);
    }
  }
}
