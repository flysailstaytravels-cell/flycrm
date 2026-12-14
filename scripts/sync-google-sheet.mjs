/**
 * Developer / Backend Google Sheets Sync Script
 * Usage: npm run sync:sheets
 *
 * Discovers all published worksheet tabs from GOOGLE_SHEET_CSV_URL's /pubhtml
 * and imports every tab idempotently into Supabase in fast batches with the
 * worksheet tab name stored as `source`.
 */

import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const idx = trimmed.indexOf("=");
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SECRET_KEY =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const SHEET_URL = process.env.GOOGLE_SHEET_CSV_URL;

if (!SUPABASE_URL || !SECRET_KEY || !SHEET_URL) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, or GOOGLE_SHEET_CSV_URL."
  );
  process.exit(1);
}

const DEFAULT_MAPPING = {
  external_id: "id",
  name: "full_name",
  phone: "phone_number",
  email: "email",
  campaign: "campaign_name",
  platform: "platform",
  message: "ad_name",
  created_at: "created_time",
};

function parseTimestamp(val) {
  const t = cleanText(val);
  if (!t) return null;
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function normalizePhone(phone) {
  if (!phone) return "";
  let digits = String(phone).replace(/[^\d+]/g, "").trim();
  if (digits.startsWith("00")) digits = digits.slice(2);
  return digits.replace(/\+/g, "");
}

function cleanText(val) {
  if (val === null || val === undefined) return null;
  const t = String(val).trim();
  return t.length > 0 ? t : null;
}

async function discoverWorksheetTabs(sheetUrl) {
  try {
    const pubHtmlUrl = sheetUrl.replace(/\/pub(?:\?.*)?$/i, "/pubhtml");
    const res = await fetch(pubHtmlUrl);
    if (!res.ok) return [{ name: "Google Sheet", csvUrl: sheetUrl }];
    const html = await res.text();
    const basePub = sheetUrl.split("?")[0];
    const matches = [
      ...html.matchAll(
        /items\.push\(\{name:\s*"([^"]+)",\s*pageUrl:\s*"[^"]*",\s*gid:\s*"([^"]+)"/g
      ),
    ];
    const tabs = [];
    const seenGids = new Set();
    for (const m of matches) {
      const name = m[1]?.trim();
      const gid = m[2]?.trim();
      if (!name || !gid || seenGids.has(gid)) continue;
      seenGids.add(gid);
      const u = new URL(basePub);
      u.searchParams.set("gid", gid);
      u.searchParams.set("single", "true");
      u.searchParams.set("output", "csv");
      tabs.push({ name, csvUrl: u.toString() });
    }
    return tabs.length > 0 ? tabs : [{ name: "Google Sheet", csvUrl: sheetUrl }];
  } catch {
    return [{ name: "Google Sheet", csvUrl: sheetUrl }];
  }
}

async function main() {
  const supabase = createClient(SUPABASE_URL, SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const tabs = await discoverWorksheetTabs(SHEET_URL);

  const { data: existingInt } = await supabase
    .from("google_sheet_integrations")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  let integration = existingInt;
  if (!integration) {
    const { data: insertedInt, error: intErr } = await supabase
      .from("google_sheet_integrations")
      .insert({
        name: "Travel Leads - FlyStay",
        sheet_url: SHEET_URL,
        sheet_tab: tabs.map((t) => t.name).join(", "),
        column_mapping: DEFAULT_MAPPING,
        is_active: true,
      })
      .select("*")
      .single();
    if (intErr) throw intErr;
    integration = insertedInt;
  } else {
    const { data: updatedInt, error: upErr } = await supabase
      .from("google_sheet_integrations")
      .update({
        name: "Travel Leads - FlyStay",
        sheet_url: SHEET_URL,
        sheet_tab: tabs.map((t) => t.name).join(", "),
        column_mapping: DEFAULT_MAPPING,
        is_active: true,
      })
      .eq("id", integration.id)
      .select("*")
      .single();
    if (upErr) throw upErr;
    integration = updatedInt;
  }

  const { data: syncLog, error: logErr } = await supabase
    .from("sync_logs")
    .insert({ integration_id: integration.id, status: "running" })
    .select("id")
    .single();
  if (logErr) throw logErr;

  const { data: existingLeads, error: existingErr } = await supabase
    .from("leads")
    .select("id, external_id, normalized_phone, source");
  if (existingErr) throw existingErr;

  const byExternalId = new Map();
  const byPhoneSource = new Map();
  for (const lead of existingLeads ?? []) {
    if (lead.external_id) byExternalId.set(lead.external_id, lead);
    if (lead.normalized_phone) {
      byPhoneSource.set(
        `${lead.normalized_phone}::${(lead.source || "").toLowerCase()}`,
        lead
      );
    }
  }

  const tabResponses = await Promise.all(
    tabs.map(async (tab) => {
      const response = await fetch(tab.csvUrl, {
        headers: { Accept: "text/csv,text/plain;q=0.9,*/*;q=0.8" },
      });
      return { tab, response };
    })
  );

  const mapping = integration.column_mapping || DEFAULT_MAPPING;
  let totalRows = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  const errors = [];
  const seen = new Set();
  const pendingInserts = [];
  const pendingUpdates = [];

  for (const { tab, response } of tabResponses) {
    if (!response.ok) {
      errors.push({ rowNumber: 0, reason: `[${tab.name}] HTTP ${response.status}` });
      continue;
    }
    const csvText = await response.text();
    const parsed = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
    });
    const rows = parsed.data ?? [];
    totalRows += rows.length;

    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      const rowNumber = i + 2;
      const name = cleanText(row[mapping.name]);
      const rawPhoneInput = cleanText(row[mapping.phone]);
      const phone = rawPhoneInput ? rawPhoneInput.replace(/^p:\s*/i, "") : null;
      const normalizedPhone = normalizePhone(phone);

      if (!name || !phone || normalizedPhone.length < 6) {
        skippedCount += 1;
        errors.push({
          rowNumber,
          reason: `[${tab.name}] Missing name or valid phone`,
        });
        continue;
      }

      const externalId = cleanText(row[mapping.external_id]);
      const source = cleanText(row[mapping.source]) || tab.name;
      const phoneSourceKey = `${normalizedPhone}::${source.toLowerCase()}`;
      const batchKey = externalId ? `ext:${externalId}` : `ps:${phoneSourceKey}`;

      if (seen.has(batchKey)) {
        skippedCount += 1;
        continue;
      }
      seen.add(batchKey);

      const createdAt = parseTimestamp(
        row[mapping.created_at] ?? row["created_time"] ?? row["created_at"]
      );

      const payload = {
        external_id: externalId,
        name,
        phone,
        normalized_phone: normalizedPhone,
        email: cleanText(row[mapping.email]),
        company: cleanText(row[mapping.company]),
        source,
        campaign: cleanText(row[mapping.campaign]),
        platform: cleanText(row[mapping.platform]),
        message: cleanText(row[mapping.message]),
        ...(createdAt ? { created_at: createdAt } : {}),
        sheet_row_number: rowNumber,
        raw_source_data: row,
      };

      const match =
        (externalId ? byExternalId.get(externalId) : undefined) ??
        byPhoneSource.get(phoneSourceKey);

      if (match) {
        pendingUpdates.push({
          id: match.id,
          rowNumber,
          tabName: tab.name,
          fields: {
            name: payload.name,
            phone: payload.phone,
            normalized_phone: payload.normalized_phone,
            email: payload.email,
            company: payload.company,
            source: payload.source,
            campaign: payload.campaign,
            platform: payload.platform,
            message: payload.message,
            ...(createdAt ? { created_at: createdAt } : {}),
            sheet_row_number: payload.sheet_row_number,
            raw_source_data: payload.raw_source_data,
          },
        });
      } else {
        pendingInserts.push({
          rowNumber,
          tabName: tab.name,
          payload: { ...payload, status: "New" },
        });
      }
    }
  }

  for (let i = 0; i < pendingInserts.length; i += 100) {
    const chunk = pendingInserts.slice(i, i + 100);
    const { error } = await supabase
      .from("leads")
      .insert(chunk.map((c) => c.payload));
    if (!error) {
      insertedCount += chunk.length;
    } else {
      for (const item of chunk) {
        const { error: singleErr } = await supabase
          .from("leads")
          .insert(item.payload);
        if (singleErr) {
          skippedCount += 1;
          errors.push({
            rowNumber: item.rowNumber,
            reason: `[${item.tabName}] ${singleErr.message}`,
          });
        } else {
          insertedCount += 1;
        }
      }
    }
  }

  for (let i = 0; i < pendingUpdates.length; i += 25) {
    const chunk = pendingUpdates.slice(i, i + 25);
    const results = await Promise.all(
      chunk.map(async (item) => {
        const { error } = await supabase
          .from("leads")
          .update(item.fields)
          .eq("id", item.id);
        return { item, error };
      })
    );
    for (const { item, error } of results) {
      if (error) {
        skippedCount += 1;
        errors.push({
          rowNumber: item.rowNumber,
          reason: `[${item.tabName}] ${error.message}`,
        });
      } else {
        updatedCount += 1;
      }
    }
  }

  const finalStatus = errors.length > 0 ? "partial" : "success";
  await supabase
    .from("sync_logs")
    .update({
      completed_at: new Date().toISOString(),
      status: finalStatus,
      inserted_count: insertedCount,
      updated_count: updatedCount,
      skipped_count: skippedCount,
      error_summary:
        errors.length > 0 ? `${errors.length} row(s) skipped.` : null,
      error_details: errors.slice(0, 100),
    })
    .eq("id", syncLog.id);

  await supabase
    .from("google_sheet_integrations")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("id", integration.id);

  await supabase.from("activity_logs").insert({
    actor_user_id: null,
    action_type: "google_sheets_sync",
    entity_type: "google_sheet_integration",
    entity_id: integration.id,
    summary: `Synced ${tabs.length} worksheet tabs: ${insertedCount} inserted, ${updatedCount} updated, ${skippedCount} skipped`,
    new_values: {
      tabs: tabs.map((t) => t.name),
      insertedCount,
      updatedCount,
      skippedCount,
      status: finalStatus,
    },
  });

  console.log(
    JSON.stringify(
      {
        status: finalStatus,
        tabs: tabs.map((t) => t.name),
        totalRows,
        insertedCount,
        updatedCount,
        skippedCount,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
