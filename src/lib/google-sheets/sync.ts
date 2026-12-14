import Papa from "papaparse";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  cleanOptionalText,
  normalizeExternalId,
  normalizePhone,
} from "@/lib/utils/normalize";
import { recordActivity } from "@/lib/activity/logger";
import type {
  GoogleSheetColumnMapping,
  GoogleSheetIntegration,
  Lead,
} from "@/types/database";

const ALLOWED_GOOGLE_HOSTS = new Set([
  "docs.google.com",
  "sheets.googleapis.com",
]);

const MAX_CSV_ROWS = 5000;
const FETCH_TIMEOUT_MS = 15_000;

export interface ValidatedSheetUrl {
  csvUrl: string;
  spreadsheetId: string | null;
}

/**
 * Validates that a sheet URL points to an allowed Google Sheets host over HTTPS
 * and normalizes /pubhtml or /edit URLs to a CSV export endpoint when possible.
 */
export function validateAndNormalizeGoogleSheetUrl(
  rawUrl: string
): { ok: true; data: ValidatedSheetUrl } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: "Invalid URL format." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Google Sheet URL must use HTTPS." };
  }

  if (!ALLOWED_GOOGLE_HOSTS.has(parsed.hostname)) {
    return {
      ok: false,
      error: "Only official Google Sheets URLs (docs.google.com) are allowed.",
    };
  }

  if (!parsed.pathname.includes("/spreadsheets/")) {
    return {
      ok: false,
      error: "URL must be a Google Sheets spreadsheet link.",
    };
  }

  // Extract spreadsheet ID from /spreadsheets/d/{id}/...
  const idMatch = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  const spreadsheetId = idMatch ? idMatch[1] : null;

  // Handle "Publish to web" URLs: /spreadsheets/d/e/2PACX-.../pubhtml or /pub
  if (parsed.pathname.includes("/spreadsheets/d/e/")) {
    const csvUrl = new URL(parsed.toString());
    csvUrl.pathname = csvUrl.pathname.replace(/\/pubhtml$/, "/pub");
    if (!csvUrl.pathname.endsWith("/pub")) {
      csvUrl.pathname = `${csvUrl.pathname.replace(/\/$/, "")}/pub`;
    }
    csvUrl.searchParams.set("output", "csv");
    return {
      ok: true,
      data: {
        csvUrl: csvUrl.toString(),
        spreadsheetId: null,
      },
    };
  }

  // Handle standard sheet URL /spreadsheets/d/{id}/edit or /export
  if (spreadsheetId) {
    const gid = parsed.searchParams.get("gid") || "0";
    const exportUrl = new URL(
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export`
    );
    exportUrl.searchParams.set("format", "csv");
    exportUrl.searchParams.set("gid", gid);
    return {
      ok: true,
      data: {
        csvUrl: exportUrl.toString(),
        spreadsheetId,
      },
    };
  }

  return {
    ok: false,
    error: "Unrecognized Google Sheets URL format. Use 'Publish to the web' CSV link.",
  };
}

export interface ParsedCsvResult {
  headers: string[];
  rows: Record<string, string>[];
  truncated: boolean;
}

export function parseCsvContent(csvText: string, maxRows = MAX_CSV_ROWS): ParsedCsvResult {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });

  const headers = (result.meta.fields ?? []).filter((h) => h.length > 0);
  const allRows = result.data ?? [];
  const truncated = allRows.length > maxRows;
  const rows = truncated ? allRows.slice(0, maxRows) : allRows;

  return { headers, rows, truncated };
}

export interface MappedLeadPayload {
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
  created_at: string | null;
  sheet_row_number: number;
  raw_source_data: Record<string, string>;
}

const ISO_TIMESTAMP_RE =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

export function parseSheetTimestamp(raw: string | null | undefined): string | null {
  const cleaned = cleanOptionalText(raw);
  if (!cleaned) return null;
  const dt = new Date(cleaned);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString();
}

export function extractSheetCreatedAt(
  row: Record<string, string>,
  mappedKey?: string
): string | null {
  const candidates = [
    mappedKey ? row[mappedKey] : undefined,
    row["created_time"],
    row["created_at"],
    row["Created Time"],
    row["Created At"],
    row["Date"],
    row["Timestamp"],
  ];

  for (const candidate of candidates) {
    const parsed = parseSheetTimestamp(candidate);
    if (parsed) return parsed;
  }

  // Fallback if a timestamp header was accidentally renamed (e.g. "`" in a sheet tab)
  for (const [key, val] of Object.entries(row)) {
    if (/follow|remark|note|closed|updated/i.test(key)) continue;
    const cleaned = cleanOptionalText(val);
    if (cleaned && ISO_TIMESTAMP_RE.test(cleaned)) {
      const parsed = parseSheetTimestamp(cleaned);
      if (parsed) return parsed;
    }
  }

  return null;
}

export type MapRowResult =
  | { valid: true; data: MappedLeadPayload }
  | { valid: false; rowNumber: number; reason: string };

export function mapSheetRowToLead(
  row: Record<string, string>,
  rowNumber: number,
  mapping: GoogleSheetColumnMapping,
  defaultSource = "Google Sheet"
): MapRowResult {
  const getVal = (colKey?: string) => {
    if (!colKey) return undefined;
    return row[colKey];
  };

  const name = cleanOptionalText(getVal(mapping.name));
  const rawPhoneInput = cleanOptionalText(getVal(mapping.phone));
  // Strip Meta/Facebook Lead Ads "p:" prefix if present (e.g. "p:+61416599994")
  const rawPhone = rawPhoneInput ? rawPhoneInput.replace(/^p:\s*/i, "") : null;
  const normalizedPhone = normalizePhone(rawPhone);

  if (!name) {
    return { valid: false, rowNumber, reason: "Missing required lead name." };
  }
  if (!rawPhone || normalizedPhone.length < 6) {
    return {
      valid: false,
      rowNumber,
      reason: `Invalid or missing phone number ('${rawPhone ?? ""}').`,
    };
  }

  const externalId = normalizeExternalId(getVal(mapping.external_id));
  const source = cleanOptionalText(getVal(mapping.source)) ?? defaultSource;
  const createdAt = extractSheetCreatedAt(row, mapping.created_at);

  return {
    valid: true,
    data: {
      external_id: externalId,
      name,
      phone: rawPhone,
      normalized_phone: normalizedPhone,
      email: cleanOptionalText(getVal(mapping.email)),
      company: cleanOptionalText(getVal(mapping.company)),
      source,
      campaign: cleanOptionalText(getVal(mapping.campaign)),
      platform: cleanOptionalText(getVal(mapping.platform)),
      message: cleanOptionalText(getVal(mapping.message)),
      created_at: createdAt,
      sheet_row_number: rowNumber,
      raw_source_data: row,
    },
  };
}

export async function fetchGoogleSheetPreview(rawUrl: string): Promise<{
  ok: boolean;
  csvUrl?: string;
  spreadsheetId?: string | null;
  headers?: string[];
  sampleRows?: Record<string, string>[];
  totalRows?: number;
  error?: string;
}> {
  const validated = validateAndNormalizeGoogleSheetUrl(rawUrl);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  try {
    const response = await fetch(validated.data.csvUrl, {
      method: "GET",
      headers: { Accept: "text/csv,text/plain;q=0.9,*/*;q=0.8" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `Google Sheets returned HTTP ${response.status}. Ensure the sheet is published to the web.`,
      };
    }

    const contentType = response.headers.get("content-type") ?? "";
    const text = await response.text();
    if (contentType.includes("text/html") || text.trimStart().startsWith("<!DOCTYPE html")) {
      return {
        ok: false,
        error:
          "Received HTML instead of CSV. Make sure the Google Sheet is published as CSV or publicly accessible.",
      };
    }

    const parsed = parseCsvContent(text);
    return {
      ok: true,
      csvUrl: validated.data.csvUrl,
      spreadsheetId: validated.data.spreadsheetId,
      headers: parsed.headers,
      sampleRows: parsed.rows.slice(0, 5),
      totalRows: parsed.rows.length,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Failed to fetch Google Sheet: ${err.message}`
          : "Failed to fetch Google Sheet.",
    };
  }
}

export interface PublishedWorksheetTab {
  name: string;
  csvUrl: string;
}

/**
 * Parses Google Sheets' /pubhtml metadata to discover every published worksheet tab
 * and build its CSV export URL.
 */
export function parsePublishedTabsFromHtml(
  pubCsvUrl: string,
  html: string
): PublishedWorksheetTab[] {
  const basePub = pubCsvUrl.split("?")[0];
  const matches = [
    ...html.matchAll(
      /items\.push\(\{name:\s*"([^"]+)",\s*pageUrl:\s*"[^"]*",\s*gid:\s*"([^"]+)"/g
    ),
  ];

  const tabs: PublishedWorksheetTab[] = [];
  const seenGids = new Set<string>();
  for (const m of matches) {
    const name = m[1]?.trim();
    const gid = m[2]?.trim();
    if (!name || !gid || seenGids.has(gid)) continue;
    seenGids.add(gid);
    const url = new URL(basePub);
    url.searchParams.set("gid", gid);
    url.searchParams.set("single", "true");
    url.searchParams.set("output", "csv");
    tabs.push({ name, csvUrl: url.toString() });
  }
  return tabs;
}

export async function fetchPublishedWorksheetTabs(
  rawCsvUrl: string,
  fallbackTabName: string
): Promise<PublishedWorksheetTab[]> {
  try {
    const pubHtmlUrl = rawCsvUrl.replace(/\/pub(?:\?.*)?$/i, "/pubhtml");
    if (!pubHtmlUrl.includes("/pubhtml")) {
      return [{ name: fallbackTabName, csvUrl: rawCsvUrl }];
    }
    const res = await fetch(pubHtmlUrl, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return [{ name: fallbackTabName, csvUrl: rawCsvUrl }];
    const html = await res.text();
    const tabs = parsePublishedTabsFromHtml(rawCsvUrl, html);
    return tabs.length > 0 ? tabs : [{ name: fallbackTabName, csvUrl: rawCsvUrl }];
  } catch {
    return [{ name: fallbackTabName, csvUrl: rawCsvUrl }];
  }
}

export interface SyncRunSummary {
  syncLogId: string;
  status: "success" | "partial" | "failed";
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  errors: { rowNumber: number; reason: string }[];
  errorSummary: string | null;
}

/**
 * Executes an idempotent Google Sheet synchronization against Supabase.
 * - Matches existing leads by external_id first, then (normalized_phone + lower(source)).
 * - Never overwrites CRM-managed fields (status, assigned_to, notes, follow-ups).
 * - Never deletes leads removed from the sheet.
 */
export async function executeGoogleSheetSync(
  supabaseAdmin: SupabaseClient,
  integration: GoogleSheetIntegration,
  actorUserId: string | null
): Promise<SyncRunSummary> {
  const { data: syncLogRow, error: logCreateErr } = await supabaseAdmin
    .from("sync_logs")
    .insert({
      integration_id: integration.id,
      status: "running",
      created_by: actorUserId,
    })
    .select("id")
    .single();

  if (logCreateErr || !syncLogRow) {
    throw new Error(`Could not initialize sync log: ${logCreateErr?.message}`);
  }

  const syncLogId = syncLogRow.id as string;
  let insertedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  const rowErrors: { rowNumber: number; reason: string }[] = [];

  try {
    const validated = validateAndNormalizeGoogleSheetUrl(integration.sheet_url);
    if (!validated.ok) {
      throw new Error(validated.error);
    }

    const tabs = await fetchPublishedWorksheetTabs(
      validated.data.csvUrl,
      integration.sheet_tab || integration.name || "Google Sheet"
    );

    // Load existing leads minimal deduplication fields in one query
    const { data: existingLeads, error: existingErr } = await supabaseAdmin
      .from("leads")
      .select("id, external_id, normalized_phone, source");

    if (existingErr) {
      throw new Error(`Failed loading existing leads: ${existingErr.message}`);
    }

    const byExternalId = new Map<string, Pick<Lead, "id" | "external_id" | "normalized_phone" | "source">>();
    const byPhoneSource = new Map<string, Pick<Lead, "id" | "external_id" | "normalized_phone" | "source">>();

    for (const lead of existingLeads ?? []) {
      if (lead.external_id) {
        byExternalId.set(lead.external_id, lead);
      }
      if (lead.normalized_phone) {
        const key = `${lead.normalized_phone}::${(lead.source || "").toLowerCase()}`;
        if (!byPhoneSource.has(key)) {
          byPhoneSource.set(key, lead);
        }
      }
    }

    const seenInBatch = new Set<string>();
    const pendingInserts: { rowNumber: number; tabName: string; payload: MappedLeadPayload }[] = [];
    const pendingUpdates: {
      id: string;
      rowNumber: number;
      tabName: string;
      fields: Record<string, unknown>;
    }[] = [];

    const tabCsvResults = await Promise.all(
      tabs.map(async (tab) => {
        const response = await fetch(tab.csvUrl, {
          method: "GET",
          headers: { Accept: "text/csv,text/plain;q=0.9,*/*;q=0.8" },
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          cache: "no-store",
        });
        return { tab, response };
      })
    );

    for (const { tab, response } of tabCsvResults) {
      if (!response.ok) {
        rowErrors.push({
          rowNumber: 0,
          reason: `Tab '${tab.name}' fetch failed with status ${response.status}.`,
        });
        continue;
      }

      const csvText = await response.text();
      if (csvText.trimStart().startsWith("<!DOCTYPE html")) {
        rowErrors.push({
          rowNumber: 0,
          reason: `Tab '${tab.name}' returned HTML instead of CSV.`,
        });
        continue;
      }

      const { rows, truncated } = parseCsvContent(csvText);
      if (truncated) {
        rowErrors.push({
          rowNumber: MAX_CSV_ROWS + 1,
          reason: `Tab '${tab.name}' exceeded ${MAX_CSV_ROWS} row limit; extra rows were skipped.`,
        });
      }

      for (let idx = 0; idx < rows.length; idx += 1) {
        const sheetRowNumber = idx + 2; // +1 header, +1 1-based index
        const mapped = mapSheetRowToLead(
          rows[idx],
          sheetRowNumber,
          integration.column_mapping,
          tab.name
        );

        if (!mapped.valid) {
          skippedCount += 1;
          rowErrors.push({
            rowNumber: sheetRowNumber,
            reason: `[${tab.name}] ${mapped.reason}`,
          });
          continue;
        }

        const payload = mapped.data;
        const phoneSourceKey = `${payload.normalized_phone}::${payload.source.toLowerCase()}`;
        const batchKey = payload.external_id
          ? `ext:${payload.external_id}`
          : `ps:${phoneSourceKey}`;

        if (seenInBatch.has(batchKey)) {
          skippedCount += 1;
          rowErrors.push({
            rowNumber: sheetRowNumber,
            reason: `[${tab.name}] Duplicate row within import batch.`,
          });
          continue;
        }
        seenInBatch.add(batchKey);

        const existing =
          (payload.external_id ? byExternalId.get(payload.external_id) : undefined) ??
          byPhoneSource.get(phoneSourceKey);

        if (existing) {
          // Update ONLY permitted source fields; never overwrite CRM-managed fields
          const updateFields: Record<string, unknown> = {
            name: payload.name,
            phone: payload.phone,
            normalized_phone: payload.normalized_phone,
            email: payload.email,
            company: payload.company,
            source: payload.source,
            campaign: payload.campaign,
            platform: payload.platform,
            message: payload.message,
            sheet_row_number: payload.sheet_row_number,
            raw_source_data: payload.raw_source_data,
          };
          if (payload.created_at) {
            updateFields.created_at = payload.created_at;
          }
          pendingUpdates.push({
            id: existing.id,
            rowNumber: sheetRowNumber,
            tabName: tab.name,
            fields: updateFields,
          });
        } else {
          pendingInserts.push({
            rowNumber: sheetRowNumber,
            tabName: tab.name,
            payload,
          });
        }
      }
    }

    // Batch inserts (100 rows per request)
    for (let i = 0; i < pendingInserts.length; i += 100) {
      const chunk = pendingInserts.slice(i, i + 100);
      const { error: batchErr } = await supabaseAdmin.from("leads").insert(
        chunk.map(({ payload }) => ({
          external_id: payload.external_id,
          name: payload.name,
          phone: payload.phone,
          normalized_phone: payload.normalized_phone,
          email: payload.email,
          company: payload.company,
          source: payload.source,
          campaign: payload.campaign,
          platform: payload.platform,
          message: payload.message,
          status: "New",
          created_at: payload.created_at ?? new Date().toISOString(),
          sheet_row_number: payload.sheet_row_number,
          raw_source_data: payload.raw_source_data,
        }))
      );

      if (!batchErr) {
        insertedCount += chunk.length;
      } else {
        // Fallback row-by-row if a chunk hits a row-specific constraint
        for (const item of chunk) {
          const { error: singleErr } = await supabaseAdmin.from("leads").insert({
            external_id: item.payload.external_id,
            name: item.payload.name,
            phone: item.payload.phone,
            normalized_phone: item.payload.normalized_phone,
            email: item.payload.email,
            company: item.payload.company,
            source: item.payload.source,
            campaign: item.payload.campaign,
            platform: item.payload.platform,
            message: item.payload.message,
            status: "New",
            created_at: item.payload.created_at ?? new Date().toISOString(),
            sheet_row_number: item.payload.sheet_row_number,
            raw_source_data: item.payload.raw_source_data,
          });
          if (singleErr) {
            skippedCount += 1;
            rowErrors.push({
              rowNumber: item.rowNumber,
              reason: `[${item.tabName}] Insert failed: ${singleErr.message}`,
            });
          } else {
            insertedCount += 1;
          }
        }
      }
    }

    // Concurrent updates (25 per batch)
    for (let i = 0; i < pendingUpdates.length; i += 25) {
      const chunk = pendingUpdates.slice(i, i + 25);
      const results = await Promise.all(
        chunk.map(async (item) => {
          const { error } = await supabaseAdmin
            .from("leads")
            .update(item.fields)
            .eq("id", item.id);
          return { item, error };
        })
      );
      for (const { item, error } of results) {
        if (error) {
          skippedCount += 1;
          rowErrors.push({
            rowNumber: item.rowNumber,
            reason: `[${item.tabName}] Update failed: ${error.message}`,
          });
        } else {
          updatedCount += 1;
        }
      }
    }

    const finalStatus: "success" | "partial" =
      rowErrors.length > 0 ? "partial" : "success";
    const errorSummary =
      rowErrors.length > 0
        ? `${rowErrors.length} row(s) skipped due to validation or duplicate checks.`
        : null;

    await supabaseAdmin
      .from("sync_logs")
      .update({
        completed_at: new Date().toISOString(),
        status: finalStatus,
        inserted_count: insertedCount,
        updated_count: updatedCount,
        skipped_count: skippedCount,
        error_summary: errorSummary,
        error_details: rowErrors.slice(0, 100),
      })
      .eq("id", syncLogId);

    await supabaseAdmin
      .from("google_sheet_integrations")
      .update({
        sheet_tab: tabs.map((t) => t.name).join(", "),
        last_synced_at: new Date().toISOString(),
      })
      .eq("id", integration.id);

    await recordActivity({
      supabase: supabaseAdmin,
      actorUserId,
      actionType: "google_sheets_sync",
      entityType: "google_sheet_integration",
      entityId: integration.id,
      summary: `Synced Google Sheet '${integration.name}': ${insertedCount} inserted, ${updatedCount} updated, ${skippedCount} skipped`,
      newValues: {
        insertedCount,
        updatedCount,
        skippedCount,
        status: finalStatus,
      },
    });

    return {
      syncLogId,
      status: finalStatus,
      insertedCount,
      updatedCount,
      skippedCount,
      errors: rowErrors,
      errorSummary,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected Google Sheet sync failure";

    await supabaseAdmin
      .from("sync_logs")
      .update({
        completed_at: new Date().toISOString(),
        status: "failed",
        inserted_count: insertedCount,
        updated_count: updatedCount,
        skipped_count: skippedCount,
        error_summary: message,
        error_details: rowErrors,
      })
      .eq("id", syncLogId);

    return {
      syncLogId,
      status: "failed",
      insertedCount,
      updatedCount,
      skippedCount,
      errors: rowErrors,
      errorSummary: message,
    };
  }
}
