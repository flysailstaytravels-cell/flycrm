import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createAdminClient,
  hasSupabaseSecretKey,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { getDefaultTimezone } from "@/lib/utils/format";
import type {
  ActivityLog,
  AppSettings,
  FollowUpWithRelations,
  GoogleSheetIntegration,
  Lead,
  LeadNote,
  LeadStatusConfig,
  LeadStatusHistory,
  LeadWithAssignee,
  Profile,
  SyncLog,
  UserRole,
} from "@/types/database";

/**
 * Lightweight column projection omitting large raw_source_data JSONB blobs
 * for overview dashboards, reports, employees, and analytics pages.
 */
export const LEAD_ANALYTICS_COLUMNS =
  "id, external_id, name, phone, normalized_phone, email, company, source, campaign, platform, status, assigned_to, assigned_at, created_at, updated_at, last_contacted_at, next_follow_up_at, closed_at, closed_reason, is_archived";

export const LEAD_LIST_COLUMNS = `${LEAD_ANALYTICS_COLUMNS}, message, notes, sheet_row_number`;

const getCachedConfigFromDb = unstable_cache(
  async (): Promise<{ settings: AppSettings; statuses: LeadStatusConfig[] }> => {
    const fallbackSettings: AppSettings = {
      id: "default",
      business_name: "FlyCRM",
      business_timezone: getDefaultTimezone(),
      follow_up_defaults: { defaultType: "Call", defaultReminderHour: 10 },
      ui_preferences: { celebrateOnWon: true },
      updated_by: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (!isSupabaseConfigured() || !hasSupabaseSecretKey()) {
      return { settings: fallbackSettings, statuses: [] };
    }

    const admin = createAdminClient();
    const [{ data: settingsRow }, { data: statusRows }] = await Promise.all([
      admin.from("app_settings").select("*").limit(1).maybeSingle(),
      admin
        .from("lead_statuses")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);

    return {
      settings: (settingsRow as AppSettings | null) ?? fallbackSettings,
      statuses: (statusRows as LeadStatusConfig[]) ?? [],
    };
  },
  ["flycrm-app-config"],
  { revalidate: 60, tags: ["crm-config"] }
);

export const getAppSettingsAndStatuses = cache(
  async (
    supabase: SupabaseClient
  ): Promise<{ settings: AppSettings; statuses: LeadStatusConfig[] }> => {
    if (hasSupabaseSecretKey()) {
      return getCachedConfigFromDb();
    }

    const [{ data: settingsRow }, { data: statusRows }] = await Promise.all([
      supabase.from("app_settings").select("*").limit(1).maybeSingle(),
      supabase
        .from("lead_statuses")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);

    const fallbackSettings: AppSettings = {
      id: "default",
      business_name: "FlyCRM",
      business_timezone: getDefaultTimezone(),
      follow_up_defaults: { defaultType: "Call", defaultReminderHour: 10 },
      ui_preferences: { celebrateOnWon: true },
      updated_by: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return {
      settings: (settingsRow as AppSettings | null) ?? fallbackSettings,
      statuses: (statusRows as LeadStatusConfig[]) ?? [],
    };
  }
);

export const getDistinctLeadSources = unstable_cache(
  async (): Promise<string[]> => {
    if (!isSupabaseConfigured() || !hasSupabaseSecretKey()) return [];
    const admin = createAdminClient();
    const { data } = await admin
      .from("leads")
      .select("source")
      .eq("is_archived", false)
      .limit(2000);
    return Array.from(
      new Set((data ?? []).map((r) => r.source).filter(Boolean))
    ).sort();
  },
  ["flycrm-distinct-sources"],
  { revalidate: 60, tags: ["lead-sources"] }
);

const getCachedAllProfiles = unstable_cache(
  async (): Promise<Profile[]> => {
    if (!isSupabaseConfigured() || !hasSupabaseSecretKey()) return [];
    const admin = createAdminClient();
    const { data } = await admin
      .from("profiles")
      .select("*")
      .order("role", { ascending: true })
      .order("full_name", { ascending: true });
    return (data as Profile[]) ?? [];
  },
  ["flycrm-all-profiles"],
  { revalidate: 60, tags: ["profiles"] }
);

export const getAllProfiles = cache(
  async (supabase: SupabaseClient): Promise<Profile[]> => {
    if (hasSupabaseSecretKey()) {
      return getCachedAllProfiles();
    }
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("role", { ascending: true })
      .order("full_name", { ascending: true });
    return (data as Profile[]) ?? [];
  }
);

export interface LeadFilterParams {
  role: UserRole;
  userId: string;
  search?: string;
  status?: string;
  source?: string;
  employeeId?: string;
  from?: string;
  to?: string;
  sort?: "newest" | "oldest" | "next_follow_up" | "status";
  page?: number;
  pageSize?: number;
  includeArchived?: boolean;
}

export async function getLeadsList(
  supabase: SupabaseClient,
  params: LeadFilterParams
): Promise<{ leads: LeadWithAssignee[]; totalCount: number }> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));
  const fromIdx = (page - 1) * pageSize;
  const toIdx = fromIdx + pageSize - 1;

  let query = supabase
    .from("leads")
    .select(
      `${LEAD_LIST_COLUMNS}, assignee:profiles!leads_assigned_to_fkey(id, full_name, email, is_active)`,
      { count: "exact" }
    );

  // Strict server-side scoping
  if (params.role !== "admin") {
    query = query.eq("assigned_to", params.userId).eq("is_archived", false);
  } else {
    if (!params.includeArchived) {
      query = query.eq("is_archived", false);
    }
    if (params.employeeId === "unassigned") {
      query = query.is("assigned_to", null);
    } else if (params.employeeId && params.employeeId !== "all") {
      query = query.eq("assigned_to", params.employeeId);
    }
  }

  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }
  if (params.source && params.source !== "all") {
    query = query.eq("source", params.source);
  }
  if (params.from) {
    query = query.gte("created_at", params.from);
  }
  if (params.to) {
    query = query.lte("created_at", params.to);
  }

  if (params.search && params.search.trim().length > 0) {
    const q = params.search.trim().replace(/[%_,]/g, "");
    if (q.length > 0) {
      query = query.or(
        `name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%,external_id.ilike.%${q}%,company.ilike.%${q}%`
      );
    }
  }

  switch (params.sort) {
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "next_follow_up":
      query = query.order("next_follow_up_at", {
        ascending: true,
        nullsFirst: false,
      });
      break;
    case "status":
      query = query.order("status", { ascending: true }).order("created_at", {
        ascending: false,
      });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const { data, count } = await query.range(fromIdx, toIdx);
  const leads = (data ?? []).map((row) => ({
    ...row,
    raw_source_data: null,
    assignee: Array.isArray(row.assignee) ? row.assignee[0] ?? null : row.assignee,
  })) as LeadWithAssignee[];

  return { leads, totalCount: count ?? 0 };
}

export async function getCalendarLeadOptions(
  supabase: SupabaseClient,
  params: { role: UserRole; userId: string }
): Promise<LeadWithAssignee[]> {
  let query = supabase
    .from("leads")
    .select("id, name, phone, source, status, assigned_to")
    .eq("is_archived", false)
    .order("created_at", { ascending: false })
    .limit(150);

  if (params.role !== "admin") {
    query = query.eq("assigned_to", params.userId);
  }

  const { data } = await query;
  return (data as LeadWithAssignee[]) ?? [];
}

export async function getLeadsForAnalytics(
  supabase: SupabaseClient,
  params: {
    role: UserRole;
    userId: string;
    from?: string;
    to?: string;
    employeeId?: string;
    source?: string;
    status?: string;
  }
): Promise<Lead[]> {
  let query = supabase
    .from("leads")
    .select(LEAD_ANALYTICS_COLUMNS)
    .eq("is_archived", false)
    .order("created_at", { ascending: false });

  if (params.role !== "admin") {
    query = query.eq("assigned_to", params.userId);
  } else if (params.employeeId && params.employeeId !== "all") {
    query = query.eq("assigned_to", params.employeeId);
  }

  if (params.from) query = query.gte("created_at", params.from);
  if (params.to) query = query.lte("created_at", params.to);
  if (params.source && params.source !== "all") {
    query = query.eq("source", params.source);
  }
  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }

  const { data } = await query;
  return (data as Lead[]) ?? [];
}

export async function getLeadDetail(
  supabase: SupabaseClient,
  params: { role: UserRole; userId: string; leadId: string }
): Promise<{
  lead: LeadWithAssignee;
  followUps: FollowUpWithRelations[];
  notes: LeadNote[];
  statusHistory: LeadStatusHistory[];
  activityLogs: ActivityLog[];
} | null> {
  let leadQuery = supabase
    .from("leads")
    .select(
      "*, assignee:profiles!leads_assigned_to_fkey(id, full_name, email, is_active)"
    )
    .eq("id", params.leadId);

  if (params.role !== "admin") {
    leadQuery = leadQuery.eq("assigned_to", params.userId).eq("is_archived", false);
  }

  const { data: leadRow } = await leadQuery.maybeSingle();
  if (!leadRow) return null;

  const lead = {
    ...leadRow,
    assignee: Array.isArray(leadRow.assignee)
      ? leadRow.assignee[0] ?? null
      : leadRow.assignee,
  } as LeadWithAssignee;

  const [
    { data: followUpRows },
    { data: noteRows },
    { data: historyRows },
    { data: activityRows },
  ] = await Promise.all([
    supabase
      .from("follow_ups")
      .select("*, assignee:profiles!follow_ups_assigned_to_fkey(id, full_name, email)")
      .eq("lead_id", params.leadId)
      .order("follow_up_at", { ascending: true }),
    supabase
      .from("lead_notes")
      .select("*, author:profiles!lead_notes_created_by_fkey(id, full_name, email, role)")
      .eq("lead_id", params.leadId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("lead_status_history")
      .select("*, actor:profiles!lead_status_history_changed_by_fkey(id, full_name, email)")
      .eq("lead_id", params.leadId)
      .order("created_at", { ascending: false }),
    supabase
      .from("activity_logs")
      .select("*, actor:profiles!activity_logs_actor_user_id_fkey(id, full_name, email, role)")
      .eq("lead_id", params.leadId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return {
    lead,
    followUps: (followUpRows ?? []) as FollowUpWithRelations[],
    notes: (noteRows ?? []) as LeadNote[],
    statusHistory: (historyRows ?? []) as LeadStatusHistory[],
    activityLogs: (activityRows ?? []) as ActivityLog[],
  };
}

export async function getFollowUpsList(
  supabase: SupabaseClient,
  params: {
    role: UserRole;
    userId: string;
    employeeId?: string;
    followUpType?: string;
    status?: string;
    limit?: number;
  }
): Promise<FollowUpWithRelations[]> {
  let query = supabase
    .from("follow_ups")
    .select(
      "*, lead:leads!follow_ups_lead_id_fkey(id, name, phone, status, source, assigned_to, is_archived), assignee:profiles!follow_ups_assigned_to_fkey(id, full_name, email)"
    )
    .order("follow_up_at", { ascending: true })
    .limit(params.limit ?? 500);

  if (params.role !== "admin") {
    query = query.eq("assigned_to", params.userId);
  } else if (params.employeeId && params.employeeId !== "all") {
    query = query.eq("assigned_to", params.employeeId);
  }

  if (params.followUpType && params.followUpType !== "all") {
    query = query.eq("follow_up_type", params.followUpType);
  }
  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }

  const { data } = await query;
  return (data ?? [])
    .map((row) => ({
      ...row,
      lead: Array.isArray(row.lead) ? row.lead[0] ?? null : row.lead,
      assignee: Array.isArray(row.assignee) ? row.assignee[0] ?? null : row.assignee,
    }))
    .filter((f) => !(f.lead as { is_archived?: boolean } | null)?.is_archived) as FollowUpWithRelations[];
}

export async function getActivityFeed(
  supabase: SupabaseClient,
  params: {
    role: UserRole;
    userId: string;
    employeeId?: string;
    actionType?: string;
    from?: string;
    to?: string;
    limit?: number;
  }
): Promise<ActivityLog[]> {
  let query = supabase
    .from("activity_logs")
    .select(
      "*, actor:profiles!activity_logs_actor_user_id_fkey(id, full_name, email, role), lead:leads!activity_logs_lead_id_fkey(id, name, phone)"
    )
    .order("created_at", { ascending: false })
    .limit(params.limit ?? 150);

  if (params.role !== "admin") {
    query = query.eq("actor_user_id", params.userId);
  } else if (params.employeeId && params.employeeId !== "all") {
    query = query.eq("actor_user_id", params.employeeId);
  }

  if (params.actionType && params.actionType !== "all") {
    query = query.eq("action_type", params.actionType);
  }
  if (params.from) {
    query = query.gte("created_at", params.from);
  }
  if (params.to) {
    query = query.lte("created_at", params.to);
  }

  const { data } = await query;
  return (data ?? []).map((row) => ({
    ...row,
    actor: Array.isArray(row.actor) ? row.actor[0] ?? null : row.actor,
    lead: Array.isArray(row.lead) ? row.lead[0] ?? null : row.lead,
  })) as ActivityLog[];
}

export async function getGoogleSheetsAdminData(supabase: SupabaseClient): Promise<{
  integrations: GoogleSheetIntegration[];
  syncLogs: SyncLog[];
}> {
  const [{ data: integrations }, { data: syncLogs }] = await Promise.all([
    supabase
      .from("google_sheet_integrations")
      .select("*")
      .order("updated_at", { ascending: false }),
    supabase
      .from("sync_logs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(10),
  ]);

  return {
    integrations: (integrations as GoogleSheetIntegration[]) ?? [],
    syncLogs: (syncLogs as SyncLog[]) ?? [],
  };
}
