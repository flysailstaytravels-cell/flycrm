import { describe, expect, it } from "vitest";
import {
  bucketFollowUps,
  calculateConversionRate,
  calculateFollowUpCompletionRate,
  calculateOverviewMetrics,
  isOverdueFollowUp,
} from "@/lib/reports/metrics";
import { resolveDateRange } from "@/lib/utils/format";
import type { FollowUp, Lead, LeadStatusConfig } from "@/types/database";

const statusConfigs: LeadStatusConfig[] = [
  {
    id: "1",
    name: "New",
    slug: "new",
    color: "#3b82f6",
    sort_order: 10,
    is_won: false,
    is_lost: false,
    is_active: true,
    created_at: "",
    updated_at: "",
  },
  {
    id: "2",
    name: "Won / Closed",
    slug: "won_closed",
    color: "#10b981",
    sort_order: 80,
    is_won: true,
    is_lost: false,
    is_active: true,
    created_at: "",
    updated_at: "",
  },
  {
    id: "3",
    name: "Lost",
    slug: "lost",
    color: "#ef4444",
    sort_order: 90,
    is_won: false,
    is_lost: true,
    is_active: true,
    created_at: "",
    updated_at: "",
  },
];

describe("Report Metrics & Follow-up Calculations", () => {
  it("computes conversion and completion rates accurately per Section 10.3", () => {
    expect(calculateConversionRate(3, 10)).toBe(30);
    expect(calculateConversionRate(0, 0)).toBe(0);
    // Cancelled follow-ups are excluded from denominator
    expect(calculateFollowUpCompletionRate(4, 1)).toBe(80);
    expect(calculateFollowUpCompletionRate(0, 0)).toBe(0);
  });

  it("detects overdue follow-ups and buckets schedule windows", () => {
    const now = new Date("2026-12-14T10:00:00.000Z");

    const baseFu = (
      id: string,
      follow_up_at: string,
      status: FollowUp["status"] = "Pending"
    ): FollowUp => ({
      id,
      lead_id: "lead-1",
      assigned_to: "emp-1",
      created_by: "emp-1",
      title: `FU ${id}`,
      follow_up_type: "Call",
      message: null,
      outcome: null,
      follow_up_at,
      status,
      completed_at: status === "Completed" ? "2026-12-13T10:00:00.000Z" : null,
      cancelled_at: null,
      cancel_reason: null,
      created_at: "2026-12-10T10:00:00.000Z",
      updated_at: "2026-12-10T10:00:00.000Z",
    });

    const followUps: FollowUp[] = [
      baseFu("overdue", "2026-12-14T08:00:00.000Z", "Pending"),
      baseFu("today", "2026-12-14T15:00:00.000Z", "Pending"),
      baseFu("tomorrow", "2026-12-15T12:00:00.000Z", "Pending"),
      baseFu("nextweek", "2026-12-18T12:00:00.000Z", "Pending"),
      baseFu("done", "2026-12-13T09:00:00.000Z", "Completed"),
      baseFu("cancelled", "2026-12-13T09:00:00.000Z", "Cancelled"),
    ];

    expect(isOverdueFollowUp(followUps[0], now)).toBe(true);
    expect(isOverdueFollowUp(followUps[1], now)).toBe(false);
    expect(isOverdueFollowUp(followUps[4], now)).toBe(false);

    const buckets = bucketFollowUps(followUps, now);
    expect(buckets.overdue.map((f) => f.id)).toEqual(["overdue"]);
    expect(buckets.dueToday.map((f) => f.id)).toEqual(["today"]);
    expect(buckets.dueTomorrow.map((f) => f.id)).toEqual(["tomorrow"]);
    expect(buckets.next7Days.map((f) => f.id)).toEqual(["nextweek"]);
    expect(buckets.completedRecently.map((f) => f.id)).toEqual(["done"]);
  });

  it("calculates overview dashboard metrics while ignoring archived leads", () => {
    const now = new Date("2026-12-14T10:00:00.000Z");
    const leads: Lead[] = [
      {
        id: "l1",
        external_id: null,
        name: "Lead 1",
        phone: "9876543210",
        normalized_phone: "9876543210",
        email: null,
        company: null,
        source: "Google Sheet",
        campaign: null,
        platform: null,
        message: null,
        status: "Won / Closed",
        assigned_to: "emp-1",
        assigned_at: "2026-12-10T10:00:00Z",
        created_at: "2026-12-10T10:00:00Z",
        updated_at: "2026-12-10T10:00:00Z",
        last_contacted_at: "2026-12-10T12:00:00Z",
        next_follow_up_at: null,
        closed_at: "2026-12-11T10:00:00Z",
        closed_reason: null,
        notes: null,
        sheet_row_number: null,
        raw_source_data: null,
        is_archived: false,
        archived_at: null,
      },
      {
        id: "l2",
        external_id: null,
        name: "Lead 2",
        phone: "9876543211",
        normalized_phone: "9876543211",
        email: null,
        company: null,
        source: "Manual",
        campaign: null,
        platform: null,
        message: null,
        status: "New",
        assigned_to: null,
        assigned_at: null,
        created_at: "2026-12-14T08:00:00Z",
        updated_at: "2026-12-14T08:00:00Z",
        last_contacted_at: null,
        next_follow_up_at: null,
        closed_at: null,
        closed_reason: null,
        notes: null,
        sheet_row_number: null,
        raw_source_data: null,
        is_archived: false,
        archived_at: null,
      },
      {
        id: "l3-archived",
        external_id: null,
        name: "Archived",
        phone: "9876543212",
        normalized_phone: "9876543212",
        email: null,
        company: null,
        source: "Manual",
        campaign: null,
        platform: null,
        message: null,
        status: "Lost",
        assigned_to: null,
        assigned_at: null,
        created_at: "2026-12-14T08:00:00Z",
        updated_at: "2026-12-14T08:00:00Z",
        last_contacted_at: null,
        next_follow_up_at: null,
        closed_at: null,
        closed_reason: null,
        notes: null,
        sheet_row_number: null,
        raw_source_data: null,
        is_archived: true,
        archived_at: "2026-12-14T09:00:00Z",
      },
    ];

    const metrics = calculateOverviewMetrics(leads, [], statusConfigs, now);
    expect(metrics.totalLeads).toBe(2);
    expect(metrics.wonLeads).toBe(1);
    expect(metrics.newLeads).toBe(1);
    expect(metrics.unassignedLeads).toBe(1);
    expect(metrics.conversionRate).toBe(50);
    expect(metrics.avgHoursToFirstContact).toBe(2);
  });

  it("resolves last_month and custom date ranges accurately", () => {
    const ref = new Date("2026-12-14T10:00:00.000Z");
    const lastMonth = resolveDateRange("last_month", undefined, undefined, ref);
    expect(lastMonth.from?.getFullYear()).toBe(2026);
    expect(lastMonth.from?.getMonth()).toBe(10); // November
    expect(lastMonth.from?.getDate()).toBe(1);
    expect(lastMonth.to?.getMonth()).toBe(10);
    expect(lastMonth.to?.getDate()).toBe(30);

    const custom = resolveDateRange("custom", "2026-09-01", "2026-09-15", ref);
    expect(custom.from?.getFullYear()).toBe(2026);
    expect(custom.from?.getMonth()).toBe(8);
    expect(custom.from?.getDate()).toBe(1);
    expect(custom.to?.getDate()).toBe(15);
  });
});
