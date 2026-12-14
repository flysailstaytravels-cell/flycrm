import { describe, expect, it } from "vitest";
import {
  createFollowUpSchema,
  createLeadSchema,
  googleSheetIntegrationSchema,
  leadStatusConfigSchema,
} from "@/lib/validations/schemas";

describe("Zod Validation Schemas", () => {
  it("validates createLeadSchema and rejects short phone numbers", () => {
    const ok = createLeadSchema.safeParse({
      name: "Jordan Taylor",
      phone: "+1 415 555 0199",
      email: "",
      source: "Website",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.email).toBeNull();
    }

    const bad = createLeadSchema.safeParse({
      name: "Jordan Taylor",
      phone: "123",
    });
    expect(bad.success).toBe(false);
  });

  it("validates createFollowUpSchema date strings", () => {
    expect(
      createFollowUpSchema.safeParse({
        leadId: "550e8400-e29b-41d4-a716-446655440000",
        title: "Call back",
        followUpType: "Call",
        followUpAt: "2026-12-20T10:30",
      }).success
    ).toBe(true);

    expect(
      createFollowUpSchema.safeParse({
        leadId: "550e8400-e29b-41d4-a716-446655440000",
        title: "Call back",
        followUpType: "Call",
        followUpAt: "not-a-date",
      }).success
    ).toBe(false);
  });

  it("validates Google Sheet integration mapping requirements", () => {
    expect(
      googleSheetIntegrationSchema.safeParse({
        name: "Leads",
        sheetUrl: "https://docs.google.com/spreadsheets/d/e/abc/pub?output=csv",
        columnMapping: { name: "Name", phone: "Phone" },
      }).success
    ).toBe(true);

    expect(
      googleSheetIntegrationSchema.safeParse({
        name: "Leads",
        sheetUrl: "https://docs.google.com/spreadsheets/d/e/abc/pub?output=csv",
        columnMapping: { name: "", phone: "Phone" },
      }).success
    ).toBe(false);
  });

  it("validates hex color in leadStatusConfigSchema", () => {
    expect(
      leadStatusConfigSchema.safeParse({
        name: "Demo Booked",
        color: "#4f46e5",
        sortOrder: 45,
      }).success
    ).toBe(true);

    expect(
      leadStatusConfigSchema.safeParse({
        name: "Demo Booked",
        color: "blue",
        sortOrder: 45,
      }).success
    ).toBe(false);
  });
});
