import { describe, expect, it } from "vitest";
import {
  AuthorizationError,
  assertPermittedLeadPayload,
  canAccessFollowUp,
  canAccessLead,
  canArchiveOrDeleteLead,
  canAssignLead,
  canManageEmployees,
  canManageIntegrations,
  canManageSettings,
  canViewAllActivityLogs,
  canViewAllReports,
} from "@/lib/permissions/guards";
import type { Profile } from "@/types/database";

const admin: Profile = {
  id: "admin-1",
  full_name: "Alex Admin",
  email: "admin@flycrm.local",
  phone: null,
  role: "admin",
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const empA: Profile = {
  id: "emp-a",
  full_name: "Emp A",
  email: "empa@flycrm.local",
  phone: null,
  role: "employee",
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const disabledEmp: Profile = {
  ...empA,
  id: "emp-disabled",
  is_active: false,
};

describe("Role & Ownership Permission Guards", () => {
  it("allows active admin to access any lead including unassigned or archived", () => {
    expect(canAccessLead(admin, { assigned_to: null, is_archived: false })).toBe(true);
    expect(canAccessLead(admin, { assigned_to: "emp-a", is_archived: true })).toBe(true);
    expect(canAssignLead(admin)).toBe(true);
    expect(canArchiveOrDeleteLead(admin)).toBe(true);
    expect(canManageEmployees(admin)).toBe(true);
    expect(canManageIntegrations(admin)).toBe(true);
    expect(canManageSettings(admin)).toBe(true);
    expect(canViewAllActivityLogs(admin)).toBe(true);
    expect(canViewAllReports(admin)).toBe(true);
  });

  it("restricts employees to only their own active assigned leads", () => {
    expect(canAccessLead(empA, { assigned_to: "emp-a", is_archived: false })).toBe(true);
    expect(canAccessLead(empA, { assigned_to: "emp-b", is_archived: false })).toBe(false);
    expect(canAccessLead(empA, { assigned_to: null, is_archived: false })).toBe(false);
    expect(canAccessLead(empA, { assigned_to: "emp-a", is_archived: true })).toBe(false);

    expect(canAssignLead(empA)).toBe(false);
    expect(canArchiveOrDeleteLead(empA)).toBe(false);
    expect(canManageEmployees(empA)).toBe(false);
    expect(canManageIntegrations(empA)).toBe(false);
    expect(canManageSettings(empA)).toBe(false);
    expect(canViewAllActivityLogs(empA)).toBe(false);
    expect(canViewAllReports(empA)).toBe(false);
  });

  it("blocks disabled users from all actions", () => {
    expect(canAccessLead(disabledEmp, { assigned_to: "emp-disabled", is_archived: false })).toBe(false);
    expect(canAccessFollowUp(disabledEmp, { assigned_to: "emp-disabled" })).toBe(false);
  });

  it("validates follow-up ownership alongside parent lead ownership", () => {
    expect(
      canAccessFollowUp(
        empA,
        { assigned_to: "emp-a" },
        { assigned_to: "emp-a", is_archived: false }
      )
    ).toBe(true);

    expect(
      canAccessFollowUp(
        empA,
        { assigned_to: "emp-b" },
        { assigned_to: "emp-a", is_archived: false }
      )
    ).toBe(false);

    expect(
      canAccessFollowUp(
        empA,
        { assigned_to: "emp-a" },
        { assigned_to: null, is_archived: false }
      )
    ).toBe(false);
  });

  it("blocks employees from updating restricted lead fields", () => {
    expect(() =>
      assertPermittedLeadPayload(empA, { name: "Updated", phone: "+91 9876543210" })
    ).not.toThrow();

    expect(() =>
      assertPermittedLeadPayload(empA, { name: "Updated", assigned_to: "emp-b" })
    ).toThrow(AuthorizationError);

    expect(() =>
      assertPermittedLeadPayload(empA, { is_archived: true })
    ).toThrow(AuthorizationError);

    expect(() =>
      assertPermittedLeadPayload(admin, { assigned_to: "emp-b", is_archived: true })
    ).not.toThrow();
  });
});
