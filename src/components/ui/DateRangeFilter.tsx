"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DatePicker } from "@/components/ui/DateTimePicker";
import { cn } from "@/lib/utils/cn";
import type { DatePreset } from "@/lib/utils/format";

const PRESET_OPTIONS: { value: DatePreset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last_7_days", label: "Last 7 days" },
  { value: "last_30_days", label: "Last 30 days" },
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "all", label: "Maximum" },
  { value: "custom", label: "Custom" },
];

export function DateRangeFilter({
  defaultPreset = "today",
  resetPage = false,
  className = "",
}: {
  defaultPreset?: DatePreset;
  resetPage?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const preset = (searchParams.get("preset") as DatePreset) ?? defaultPreset;
  const fromVal = searchParams.get("from") ?? "";
  const toVal = searchParams.get("to") ?? "";

  function pushParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    if (resetPage) next.set("page", "1");
    router.push(`${pathname}?${next.toString()}`);
  }

  function handlePresetClick(value: DatePreset) {
    if (value === "custom") {
      pushParams({ preset: "custom" });
    } else if (value === defaultPreset) {
      pushParams({ preset: null, from: null, to: null });
    } else {
      pushParams({ preset: value, from: null, to: null });
    }
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <div
        className="inline-flex flex-wrap items-center gap-1 bg-neutral-100 p-1 rounded-2xl lg:rounded-full border border-neutral-200/90 max-w-full"
        role="group"
        aria-label="Date range filter"
      >
        {PRESET_OPTIONS.map((opt) => {
          const active = preset === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => handlePresetClick(opt.value)}
              aria-pressed={active}
              className={cn(
                "h-7 px-2.5 sm:px-3 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap",
                active
                  ? "bg-[#0c0c0e] text-white shadow-2xs"
                  : "text-neutral-600 hover:text-black hover:bg-white"
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {preset === "custom" ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <DatePicker
            aria-label="From date"
            placeholder="From date"
            disableFuture
            value={fromVal}
            onChange={(val) =>
              pushParams({ preset: "custom", from: val || null })
            }
            className="w-36"
            triggerClassName="h-8 text-xs rounded-full px-3"
          />
          <span className="text-xs text-slate-400">to</span>
          <DatePicker
            aria-label="To date"
            placeholder="To date"
            disableFuture
            value={toVal}
            onChange={(val) =>
              pushParams({ preset: "custom", to: val || null })
            }
            className="w-36"
            triggerClassName="h-8 text-xs rounded-full px-3"
          />
        </div>
      ) : null}
    </div>
  );
}
