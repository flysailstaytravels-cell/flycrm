import { NextResponse } from "next/server";
import { createAdminClient, hasSupabaseSecretKey } from "@/lib/supabase/server";
import { executeGoogleSheetSync } from "@/lib/google-sheets/sync";
import type { GoogleSheetIntegration } from "@/types/database";

export async function GET(request: Request) {
  return handleCronSync(request);
}

export async function POST(request: Request) {
  return handleCronSync(request);
}

async function handleCronSync(request: Request) {
  const configuredSecret = process.env.CRON_SECRET;
  if (!configuredSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on the server." },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token || token !== configuredSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!hasSupabaseSecretKey()) {
    return NextResponse.json(
      { error: "SUPABASE_SECRET_KEY is required for scheduled sync." },
      { status: 500 }
    );
  }

  const supabaseAdmin = createAdminClient();
  const { data: integrations, error } = await supabaseAdmin
    .from("google_sheet_integrations")
    .select("*")
    .eq("is_active", true);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load active integrations." },
      { status: 500 }
    );
  }

  const results = [];
  for (const integration of integrations ?? []) {
    const summary = await executeGoogleSheetSync(
      supabaseAdmin,
      integration as GoogleSheetIntegration,
      null
    );
    results.push({
      integrationId: integration.id,
      name: integration.name,
      ...summary,
    });
  }

  return NextResponse.json({ ok: true, syncedIntegrations: results.length, results });
}
