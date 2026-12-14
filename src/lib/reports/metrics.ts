import { addDays, endOfDay, format, startOfDay } from "date-fns";
import type { FollowUp, Lead, LeadStatusConfig, Profile } from "@/types/database";

export interface OverviewMetrics {
  totalLeads: number;
  newLeads: number;
  unassignedLeads: number;
  assignedLeads: number;
  inProgressLeads: number;
  followUpDueToday: number;
  overdueFollowUps: number;
  wonLeads: number;
  lostLeads: number;
  conversionRate: number;
  followUpCompletionRate: number;
  totalFollowUpsScheduled: number;
  completedFollowUps: number;
  contactedLeads: number;
  avgHoursToFirstContact: number | null;
}

/**
 * Computes Conversion Rate = Won leads / Eligible leads * 100
 * Documented in Section 10.3.
 */
export function calculateConversionRate(wonLeads: number, eligibleLeads: number): number {
  if (eligibleLeads <= 0) return 0;
  return Number(((wonLeads / eligibleLeads) * 100).toFixed(1));
}

/**
 * Computes Follow-up Completion Rate = Completed / (Completed + Pending/Due) * 100
 * Cancelled follow-ups are excluded per Section 10.3.
 */
export function calculateFollowUpCompletionRate(
  completedCount: number,
  pendingCount: number
): number {
  const denom = completedCount + pendingCount;
  if (denom <= 0) return 0;
  return Number(((completedCount / denom) * 100).toFixed(1));
}

export function isOverdueFollowUp(
  followUp: Pick<FollowUp, "status" | "follow_up_at">,
  now: Date = new Date()
): boolean {
  if (followUp.status !== "Pending") return false;
  return new Date(followUp.follow_up_at).getTime() < now.getTime();
}

export function calculateOverviewMetrics(
  leads: Lead[],
  followUps: FollowUp[],
  statusConfigs: LeadStatusConfig[],
  now: Date = new Date()
): OverviewMetrics {
  const wonSet = new Set(statusConfigs.filter((s) => s.is_won).map((s) => s.name));
  const lostSet = new Set(statusConfigs.filter((s) => s.is_lost).map((s) => s.name));
  if (wonSet.size === 0) wonSet.add("Won / Closed");
  if (lostSet.size === 0) lostSet.add("Lost");

  const activeLeads = leads.filter((l) => !l.is_archived);
  const totalLeads = activeLeads.length;
  const newLeads = activeLeads.filter((l) => l.status === "New").length;
  const unassignedLeads = activeLeads.filter((l) => !l.assigned_to).length;
  const assignedLeads = activeLeads.filter((l) => Boolean(l.assigned_to)).length;
  const wonLeads = activeLeads.filter((l) => wonSet.has(l.status)).length;
  const lostLeads = activeLeads.filter((l) => lostSet.has(l.status)).length;
  const inProgressLeads = activeLeads.filter(
    (l) => !wonSet.has(l.status) && !lostSet.has(l.status) && l.status !== "New"
  ).length;
  const contactedLeads = activeLeads.filter((l) => Boolean(l.last_contacted_at)).length;

  const contactDiffHours: number[] = [];
  for (const lead of activeLeads) {
    if (lead.last_contacted_at) {
      const diff =
        (new Date(lead.last_contacted_at).getTime() - new Date(lead.created_at).getTime()) /
        (1000 * 60 * 60);
      if (diff >= 0) contactDiffHours.push(diff);
    }
  }
  const avgHoursToFirstContact =
    contactDiffHours.length > 0
      ? Number(
          (
            contactDiffHours.reduce((sum, h) => sum + h, 0) / contactDiffHours.length
          ).toFixed(1)
        )
      : null;

  const todayStart = startOfDay(now).getTime();
  const todayEnd = endOfDay(now).getTime();

  const nonCancelled = followUps.filter((f) => f.status !== "Cancelled");
  const pending = nonCancelled.filter((f) => f.status === "Pending");
  const completed = nonCancelled.filter((f) => f.status === "Completed");

  const followUpDueToday = pending.filter((f) => {
    const t = new Date(f.follow_up_at).getTime();
    return t >= todayStart && t <= todayEnd;
  }).length;

  const overdueFollowUps = pending.filter((f) => isOverdueFollowUp(f, now)).length;

  return {
    totalLeads,
    newLeads,
    unassignedLeads,
    assignedLeads,
    inProgressLeads,
    followUpDueToday,
    overdueFollowUps,
    wonLeads,
    lostLeads,
    conversionRate: calculateConversionRate(wonLeads, totalLeads),
    followUpCompletionRate: calculateFollowUpCompletionRate(
      completed.length,
      pending.length
    ),
    totalFollowUpsScheduled: nonCancelled.length,
    completedFollowUps: completed.length,
    contactedLeads,
    avgHoursToFirstContact,
  };
}

export function groupLeadsByDay(leads: Lead[]): { date: string; count: number; won: number }[] {
  const map = new Map<string, { count: number; won: number }>();
  for (const lead of leads) {
    if (lead.is_archived) continue;
    const dayKey = format(new Date(lead.created_at), "yyyy-MM-dd");
    const entry = map.get(dayKey) ?? { count: 0, won: 0 };
    entry.count += 1;
    if (lead.status === "Won / Closed") {
      entry.won += 1;
    }
    map.set(dayKey, entry);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, vals]) => ({
      date: format(new Date(date), "MMM d"),
      count: vals.count,
      won: vals.won,
    }));
}

export function groupLeadsByField(
  leads: Lead[],
  field: "status" | "source" | "platform" | "campaign"
): { name: string; count: number }[] {
  const map = new Map<string, number>();
  for (const lead of leads) {
    if (lead.is_archived) continue;
    const key = (lead[field] || "Unknown").trim() || "Unknown";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export interface EmployeePerformanceRow {
  employeeId: string;
  employeeName: string;
  totalAssigned: number;
  wonLeads: number;
  lostLeads: number;
  activeLeads: number;
  conversionRate: number;
  completedFollowUps: number;
  pendingFollowUps: number;
  overdueFollowUps: number;
  followUpCompletionRate: number;
}

export function buildEmployeePerformance(
  employees: Profile[],
  leads: Lead[],
  followUps: FollowUp[],
  statusConfigs: LeadStatusConfig[],
  now: Date = new Date()
): EmployeePerformanceRow[] {
  const wonSet = new Set(statusConfigs.filter((s) => s.is_won).map((s) => s.name));
  const lostSet = new Set(statusConfigs.filter((s) => s.is_lost).map((s) => s.name));
  if (wonSet.size === 0) wonSet.add("Won / Closed");
  if (lostSet.size === 0) lostSet.add("Lost");

  return employees.map((emp) => {
    const empLeads = leads.filter((l) => !l.is_archived && l.assigned_to === emp.id);
    const empFollowUps = followUps.filter((f) => f.assigned_to === emp.id);
    const wonLeads = empLeads.filter((l) => wonSet.has(l.status)).length;
    const lostLeads = empLeads.filter((l) => lostSet.has(l.status)).length;
    const pendingFollowUps = empFollowUps.filter((f) => f.status === "Pending");
    const completedFollowUps = empFollowUps.filter((f) => f.status === "Completed");
    const overdueFollowUps = pendingFollowUps.filter((f) =>
      isOverdueFollowUp(f, now)
    ).length;

    return {
      employeeId: emp.id,
      employeeName: emp.full_name,
      totalAssigned: empLeads.length,
      wonLeads,
      lostLeads,
      activeLeads: empLeads.length - wonLeads - lostLeads,
      conversionRate: calculateConversionRate(wonLeads, empLeads.length),
      completedFollowUps: completedFollowUps.length,
      pendingFollowUps: pendingFollowUps.length,
      overdueFollowUps,
      followUpCompletionRate: calculateFollowUpCompletionRate(
        completedFollowUps.length,
        pendingFollowUps.length
      ),
    };
  });
}

export function bucketFollowUps<T extends FollowUp>(
  followUps: T[],
  now: Date = new Date()
): {
  overdue: T[];
  dueToday: T[];
  dueTomorrow: T[];
  next7Days: T[];
  completedRecently: T[];
} {
  const todayStart = startOfDay(now).getTime();
  const todayEnd = endOfDay(now).getTime();
  const tomorrowStart = startOfDay(addDays(now, 1)).getTime();
  const tomorrowEnd = endOfDay(addDays(now, 1)).getTime();
  const next7End = endOfDay(addDays(now, 7)).getTime();
  const recentCompletedCutoff = addDays(now, -7).getTime();

  const overdue: T[] = [];
  const dueToday: T[] = [];
  const dueTomorrow: T[] = [];
  const next7Days: T[] = [];
  const completedRecently: T[] = [];

  for (const fu of followUps) {
    if (fu.status === "Pending") {
      const ts = new Date(fu.follow_up_at).getTime();
      if (ts < now.getTime()) {
        overdue.push(fu);
      } else if (ts >= todayStart && ts <= todayEnd) {
        dueToday.push(fu);
      } else if (ts >= tomorrowStart && ts <= tomorrowEnd) {
        dueTomorrow.push(fu);
      } else if (ts > tomorrowEnd && ts <= next7End) {
        next7Days.push(fu);
      }
    } else if (fu.status === "Completed") {
      const completedTs = fu.completed_at
        ? new Date(fu.completed_at).getTime()
        : new Date(fu.updated_at).getTime();
      if (completedTs >= recentCompletedCutoff) {
        completedRecently.push(fu);
      }
    }
  }

  return { overdue, dueToday, dueTomorrow, next7Days, completedRecently };
}
