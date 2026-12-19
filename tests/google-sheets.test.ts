import { describe, expect, it } from "vitest";
import {
  hasLeadSourceChanges,
  mapSheetRowToLead,
  parseCsvContent,
  parsePublishedTabsFromHtml,
  validateAndNormalizeGoogleSheetUrl,
} from "@/lib/google-sheets/sync";
import { normalizeExternalId, normalizePhone } from "@/lib/utils/normalize";
import type { GoogleSheetColumnMapping } from "@/types/database";

describe("Google Sheets URL Validation & CSV Mapping", () => {
  it("accepts and normalizes published Google Sheets URLs", () => {
    const pubHtml = validateAndNormalizeGoogleSheetUrl(
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vExampleSheet/pubhtml"
    );
    expect(pubHtml.ok).toBe(true);
    if (pubHtml.ok) {
      expect(pubHtml.data.csvUrl).toContain("/pub?output=csv");
    }

    const editLink = validateAndNormalizeGoogleSheetUrl(
      "https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=123"
    );
    expect(editLink.ok).toBe(true);
    if (editLink.ok) {
      expect(editLink.data.csvUrl).toBe(
        "https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/export?format=csv&gid=0"
      );
      expect(editLink.data.spreadsheetId).toBe(
        "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
      );
    }
  });

  it("rejects non-HTTPS, localhost, and non-Google domains", () => {
    expect(
      validateAndNormalizeGoogleSheetUrl("http://docs.google.com/spreadsheets/d/abc/pub").ok
    ).toBe(false);
    expect(
      validateAndNormalizeGoogleSheetUrl("https://localhost:3000/spreadsheets/d/abc").ok
    ).toBe(false);
    expect(
      validateAndNormalizeGoogleSheetUrl("https://evil.example.com/spreadsheets/d/abc").ok
    ).toBe(false);
  });

  it("normalizes phone numbers and external IDs consistently", () => {
    expect(normalizePhone("+91 98765-43210")).toBe("919876543210");
    expect(normalizePhone("001 (415) 555-0142")).toBe("14155550142");
    expect(normalizePhone("abc")).toBe("");
    expect(normalizeExternalId("  GS-101  ")).toBe("GS-101");
    expect(normalizeExternalId("   ")).toBeNull();
  });

  it("parses CSV and validates mapped rows while skipping malformed rows", () => {
    const csv = [
      "ID,Full Name,Phone,Email,Source,Message",
      "ROW-1,Priya Sharma,+91 98765 43210,priya@example.com,Meta Ads,Interested",
      "ROW-2,,+91 98765 00000,bad@example.com,Meta Ads,Missing name",
      "ROW-3,No Phone Lead,123,nophone@example.com,Website,Too short phone",
    ].join("\n");

    const parsed = parseCsvContent(csv);
    expect(parsed.headers).toEqual([
      "ID",
      "Full Name",
      "Phone",
      "Email",
      "Source",
      "Message",
    ]);
    expect(parsed.rows).toHaveLength(3);

    const mapping: GoogleSheetColumnMapping = {
      external_id: "ID",
      name: "Full Name",
      phone: "Phone",
      email: "Email",
      source: "Source",
      message: "Message",
    };

    const row1 = mapSheetRowToLead(parsed.rows[0], 2, mapping);
    expect(row1.valid).toBe(true);
    if (row1.valid) {
      expect(row1.data.external_id).toBe("ROW-1");
      expect(row1.data.normalized_phone).toBe("919876543210");
      expect(row1.data.source).toBe("Meta Ads");
    }

    const row2 = mapSheetRowToLead(parsed.rows[1], 3, mapping);
    expect(row2.valid).toBe(false);

    const row3 = mapSheetRowToLead(parsed.rows[2], 4, mapping);
    expect(row3.valid).toBe(false);
  });

  it("strips Meta Lead Ads 'p:' prefix from phone numbers", () => {
    const mapping: GoogleSheetColumnMapping = {
      external_id: "id",
      name: "full_name",
      phone: "phone_number",
      email: "email",
      campaign: "campaign_name",
      platform: "platform",
    };

    const res = mapSheetRowToLead(
      {
        id: "l:1036033766085031",
        created_time: "2026-09-10T14:21:03+05:30",
        full_name: "Nandni",
        phone_number: "p:+61416599994",
        email: "nandnikumar23@gmail.com",
        campaign_name: "FlySailStay Travels - Bali Holiday Leads",
        platform: "fb",
      },
      2,
      mapping,
      "Travel Leads - FlyStay"
    );

    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.data.phone).toBe("+61416599994");
      expect(res.data.normalized_phone).toBe("61416599994");
      expect(res.data.external_id).toBe("l:1036033766085031");
      expect(res.data.source).toBe("Travel Leads - FlyStay");
      expect(res.data.platform).toBe("fb");
      expect(res.data.created_at).toBe("2026-09-10T08:51:03.000Z");
    }
  });

  it("extracts all published worksheet tabs and builds per-tab CSV URLs", () => {
    const html = `
      items.push({name: "BALI", pageUrl: "https://docs.google.com/.../pubhtml?gid=0", gid: "0", printable: true});
      items.push({name: "New Zealand", pageUrl: "https://docs.google.com/.../pubhtml?gid=1191137429", gid: "1191137429", printable: true});
    `;
    const tabs = parsePublishedTabsFromHtml(
      "https://docs.google.com/spreadsheets/d/e/2PACX-test/pub?output=csv",
      html
    );
    expect(tabs).toEqual([
      {
        name: "BALI",
        csvUrl:
          "https://docs.google.com/spreadsheets/d/e/2PACX-test/pub?gid=0&single=true&output=csv",
      },
      {
        name: "New Zealand",
        csvUrl:
          "https://docs.google.com/spreadsheets/d/e/2PACX-test/pub?gid=1191137429&single=true&output=csv",
      },
    ]);
  });

  it("recovers original ISO timestamp when created_time is blank and header was overwritten", () => {
    const mapping: GoogleSheetColumnMapping = {
      external_id: "id",
      name: "full_name",
      phone: "phone_number",
      created_at: "created_time",
    };

    const res = mapSheetRowToLead(
      {
        id: "l:1839027770607546",
        "`": "2026-10-05T02:18:49+05:30",
        full_name: "Shyama",
        phone_number: "p:+919867051305",
        created_time: "",
      },
      2,
      mapping,
      "THAILAND INDIA"
    );

    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.data.created_at).toBe("2026-10-04T20:48:49.000Z");
    }
  });

  it("maps newly added worksheet tabs using flexible column header aliases", () => {
    const defaultMapping: GoogleSheetColumnMapping = {
      external_id: "id",
      name: "full_name",
      phone: "phone_number",
      email: "email",
      campaign: "campaign_name",
      platform: "platform",
      message: "ad_name",
      created_at: "created_time",
    };

    const res = mapSheetRowToLead(
      {
        Name: "Aarav Patel",
        Mobile: "+91 98765 11223",
        Email: "aarav@example.com",
        Campaign: "Maldives Summer 2027",
        Remarks: "Interested in 5-night water villa",
        Date: "2026-12-19T09:15:00+05:30",
      },
      2,
      defaultMapping,
      "MALDIVES INDIA"
    );

    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.data.name).toBe("Aarav Patel");
      expect(res.data.normalized_phone).toBe("919876511223");
      expect(res.data.source).toBe("MALDIVES INDIA");
      expect(res.data.campaign).toBe("Maldives Summer 2027");
      expect(res.data.message).toBe("Interested in 5-night water villa");
      expect(res.data.created_at).toBe("2026-12-19T03:45:00.000Z");
    }
  });

  it("detects real source edits while skipping unchanged rows", () => {
    const row = {
      id: "l:1001",
      full_name: "Nandni",
      phone_number: "p:+61416599994",
      email: "nandni@example.com",
      created_time: "2026-09-10T14:21:03+05:30",
    };
    const mapped = mapSheetRowToLead(
      row,
      2,
      { external_id: "id", name: "full_name", phone: "phone_number", email: "email", created_at: "created_time" },
      "BALI"
    );
    expect(mapped.valid).toBe(true);
    if (!mapped.valid) return;

    const existing = {
      id: "uuid-1",
      external_id: "l:1001",
      normalized_phone: "61416599994",
      name: "Nandni",
      phone: "+61416599994",
      email: "nandni@example.com",
      company: null,
      source: "BALI",
      campaign: null,
      platform: null,
      message: null,
      created_at: "2026-09-10T08:51:03+00:00",
      sheet_row_number: 2,
      raw_source_data: row,
    };

    expect(hasLeadSourceChanges(existing, mapped.data)).toBe(false);

    const edited = mapSheetRowToLead(
      { ...row, remarks: "Called once" },
      2,
      { external_id: "id", name: "full_name", phone: "phone_number", email: "email", created_at: "created_time" },
      "BALI"
    );
    expect(edited.valid).toBe(true);
    if (edited.valid) {
      expect(hasLeadSourceChanges(existing, edited.data)).toBe(true);
    }
  });
});
