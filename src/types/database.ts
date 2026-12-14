export type UserRole = "admin" | "employee";

export type FollowUpType = "Call" | "WhatsApp" | "Email" | "Meeting" | "Other";
export type FollowUpStatus = "Pending" | "Completed" | "Cancelled";
export type NoteType = "internal_note" | "call_note" | "logged_message";
export type SyncRunStatus = "running" | "success" | "partial" | "failed";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LeadStatusConfig {
  id: string;
  name: string;
  slug: string;
  color: string;
  sort_order: number;
  is_won: boolean;
  is_lost: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Lead {
  id: string;
  external_id: string | null;
  name: string;
  phone: string;
  normalized_phone: string;
  email: string | null;
  company: string | null;
  source: string;
  campaign: string | null;
  platform: string | null;
  message: string | null;
  status: string;
  assigned_to: string | null;
  assigned_at: string | null;
  created_at: string;
  updated_at: string;
  last_contacted_at: string | null;
  next_follow_up_at: string | null;
  closed_at: string | null;
  closed_reason: string | null;
  notes: string | null;
  sheet_row_number: number | null;
  raw_source_data: Record<string, unknown> | null;
  is_archived: boolean;
  archived_at: string | null;
}

export interface LeadWithAssignee extends Lead {
  assignee?: Pick<Profile, "id" | "full_name" | "email" | "is_active"> | null;
}

export interface FollowUp {
  id: string;
  lead_id: string;
  assigned_to: string;
  created_by: string;
  title: string;
  follow_up_type: FollowUpType;
  message: string | null;
  outcome: string | null;
  follow_up_at: string;
  status: FollowUpStatus;
  completed_at: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface FollowUpWithRelations extends FollowUp {
  lead?: Pick<Lead, "id" | "name" | "phone" | "status" | "source" | "assigned_to"> | null;
  assignee?: Pick<Profile, "id" | "full_name" | "email"> | null;
}

export interface LeadNote {
  id: string;
  lead_id: string;
  created_by: string;
  body: string;
  note_type: NoteType;
  follow_up_type: FollowUpType | null;
  outcome: string | null;
  is_sent_externally: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  author?: Pick<Profile, "id" | "full_name" | "email" | "role"> | null;
}

export interface LeadStatusHistory {
  id: string;
  lead_id: string;
  changed_by: string | null;
  old_status: string | null;
  new_status: string;
  note: string | null;
  created_at: string;
  actor?: Pick<Profile, "id" | "full_name" | "email"> | null;
}

export interface ActivityLog {
  id: string;
  actor_user_id: string | null;
  action_type: string;
  entity_type: string;
  entity_id: string;
  lead_id: string | null;
  summary: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  actor?: Pick<Profile, "id" | "full_name" | "email" | "role"> | null;
  lead?: Pick<Lead, "id" | "name" | "phone"> | null;
}

export interface GoogleSheetColumnMapping {
  external_id?: string;
  name: string;
  phone: string;
  email?: string;
  company?: string;
  source?: string;
  campaign?: string;
  platform?: string;
  message?: string;
  created_at?: string;
}

export interface GoogleSheetIntegration {
  id: string;
  name: string;
  sheet_url: string;
  spreadsheet_id: string | null;
  sheet_tab: string | null;
  column_mapping: GoogleSheetColumnMapping;
  is_active: boolean;
  last_synced_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SyncLog {
  id: string;
  integration_id: string;
  started_at: string;
  completed_at: string | null;
  status: SyncRunStatus;
  inserted_count: number;
  updated_count: number;
  skipped_count: number;
  error_summary: string | null;
  error_details: unknown;
  created_by: string | null;
}

export interface AppSettings {
  id: string;
  business_name: string;
  business_timezone: string;
  follow_up_defaults: {
    defaultType?: FollowUpType;
    defaultReminderHour?: number;
  };
  ui_preferences: {
    celebrateOnWon?: boolean;
  };
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}
