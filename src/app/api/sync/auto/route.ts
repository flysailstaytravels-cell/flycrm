import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import {
  createAdminClient,
  hasSupabaseSecretKey,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  ensureBackendGoogleSheetIntegration,
  runCoalescedGoogleSheetSync,
} from "@/lib/google-sheets/sync";
import { revalidateLeadPaths } from "@/lib/google-sheets/revalidate";

const AUTO_SYNC_COOLDOWN_MS = 60_000;
const RUNNING_LOCK_STALE_MS = 120_000;

export async function POST() {
  if (!isSupabaseConfigured() || !hasSupabaseSecretKey()) {
    return NextResponse.json({ ok: true, synced: false, skipped: true });
  }

  const ctx = await getAuthContext();
  if (!ctx || !ctx.profile.is_active) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabaseAdmin = createAdminClient();
    const integration = await ensureBackendGoogleSheetIntegration(supabaseAdmin);
    if (!integration) {
      return NextResponse.json({ ok: true, synced: false, skipped: true });
    }

    if (integration.last_synced_at) {
      const elapsedMs = Date.now() - Date.parse(integration.last_synced_at);
      if (elapsedMs >= 0 && elapsedMs < AUTO_SYNC_COOLDOWN_MS) {
        return NextResponse.json({
          ok: true,
          synced: false,
          skipped: true,
          nextSyncInMs: AUTO_SYNC_COOLDOWN_MS - elapsedMs,
        });
      }
    }

    // Avoid launching overlapping syncs across serverless instances
    const staleCutoff = new Date(Date.now() - RUNNING_LOCK_STALE_MS).toISOString();
    const { data: runningLog } = await supabaseAdmin
      .from("sync_logs")
      .select("id")
      .eq("integration_id", integration.id)
      .eq("status", "running")
      .gte("started_at", staleCutoff)
      .limit(1)
      .maybeSingle();

    if (runningLog) {
      return NextResponse.json({ ok: true, synced: false, skipped: true });
    }

    const summary = await runCoalescedGoogleSheetSync(
      supabaseAdmin,
      integration,
      null
    );

    if (summary.insertedCount > 0 || summary.updatedCount > 0) {
      revalidateLeadPaths();
    }

    return NextResponse.json({
      ok: summary.status !== "failed",
      synced: true,
      insertedCount: summary.insertedCount,
      updatedCount: summary.updatedCount,
      skippedCount: summary.skippedCount,
    });
  } catch {
    return NextResponse.json(
      { ok: false, synced: false, error: "Background sync failed." },
      { status: 500 }
    );
  }
}
