import React from "react";

const HIDDEN_KEYS = new Set([
  "full_name",
  "phone_number",
  "email",
  "id",
  "ad_id",
  "form_id",
  "adset_id",
  "campaign_id",
  "ad id",
  "form id",
  "adset id",
  "campaign id",
  "inbox_url",
  "inbox url",
  "`",
]);

export function SourceSheetFields({
  rawSourceData,
  title = "Other Details",
}: {
  rawSourceData: Record<string, unknown> | null | undefined;
  title?: string;
}) {
  if (!rawSourceData) return null;

  const entries = Object.entries(rawSourceData).filter(([key, val]) => {
    if (HIDDEN_KEYS.has(key.trim().toLowerCase())) return false;
    if (val === null || val === undefined) return false;
    return String(val).trim().length > 0;
  });

  if (entries.length === 0) return null;

  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
        {title}
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 rounded-xl p-3.5 border border-slate-200/70">
        {entries.map(([key, val]) => (
          <div key={key} className="min-w-0">
            <span className="text-slate-400 block truncate capitalize">
              {key.trim().replace(/_/g, " ")}
            </span>
            <span className="font-medium text-slate-800 break-words whitespace-pre-wrap">
              {String(val)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
