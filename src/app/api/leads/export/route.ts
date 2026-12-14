import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAuthContext } from "@/lib/auth/session";
import { resolveDateRange, type DatePreset } from "@/lib/utils/format";
import { escapeCsvCell } from "@/lib/utils/normalize";

export async function GET(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.profile.is_active) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const source = searchParams.get("source");

  const supabase = await createClient();
  let query = supabase
    .from("leads")
    .select(
      "id, external_id, name, phone, email, company, source, campaign, platform, status, assigned_to, last_contacted_at, next_follow_up_at, closed_at, created_at, assignee:profiles!leads_assigned_to_fkey(full_name)"
    )
    .eq("is_archived", false)
    .order("created_at", { ascending: false })
    .limit(5000);

  // Enforce strict employee scoping on server
  if (ctx.profile.role !== "admin") {
    query = query.eq("assigned_to", ctx.userId);
  } else {
    const employeeId = searchParams.get("employee");
    if (employeeId === "unassigned") {
      query = query.is("assigned_to", null);
    } else if (employeeId && employeeId !== "all") {
      query = query.eq("assigned_to", employeeId);
    }
  }

  if (status && status !== "all") {
    query = query.eq("status", status);
  }
  if (source && source !== "all") {
    query = query.eq("source", source);
  }

  const preset = (searchParams.get("preset") as DatePreset) ?? "today";
  const { from, to } = resolveDateRange(
    preset,
    searchParams.get("from") ?? undefined,
    searchParams.get("to") ?? undefined
  );
  if (from) query = query.gte("created_at", from.toISOString());
  if (to) query = query.lte("created_at", to.toISOString());

  const { data: leads, error } = await query;
  if (error) {
    return NextResponse.json({ error: "Failed to export leads." }, { status: 500 });
  }

  const headers = [
    "ID",
    "External ID",
    "Name",
    "Phone",
    "Email",
    "Company",
    "Source",
    "Campaign",
    "Platform",
    "Status",
    "Assigned Employee",
    "Last Contacted",
    "Next Follow-up",
    "Closed At",
    "Created At",
  ];

  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const lead of leads ?? []) {
    const assigneeObj = Array.isArray(lead.assignee) ? lead.assignee[0] : lead.assignee;
    lines.push(
      [
        lead.id,
        lead.external_id,
        lead.name,
        lead.phone,
        lead.email,
        lead.company,
        lead.source,
        lead.campaign,
        lead.platform,
        lead.status,
        assigneeObj?.full_name ?? "Unassigned",
        lead.last_contacted_at,
        lead.next_follow_up_at,
        lead.closed_at,
        lead.created_at,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  const csvBody = lines.join("\r\n");
  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="flycrm-leads-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
