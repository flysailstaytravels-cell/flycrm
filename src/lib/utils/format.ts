import {
  startOfDay,
  endOfDay,
  subDays,
  startOfMonth,
  endOfMonth,
  subMonths,
} from "date-fns";

export type DatePreset =
  | "today"
  | "yesterday"
  | "last_7_days"
  | "last_30_days"
  | "this_month"
  | "last_month"
  | "all"
  | "custom";

export function getDefaultTimezone(): string {
  return process.env.NEXT_PUBLIC_DEFAULT_TIMEZONE || "Asia/Kolkata";
}

export function formatDateTimeInTz(
  value: string | Date | null | undefined,
  timezone: string = getDefaultTimezone(),
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  }
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", {
      ...options,
      timeZone: timezone,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", options).format(date);
  }
}

export function formatDateInTz(
  value: string | Date | null | undefined,
  timezone: string = getDefaultTimezone()
): string {
  return formatDateTimeInTz(value, timezone, { dateStyle: "medium" });
}

export function formatRelativeAge(createdAt: string | Date, now: Date = new Date()): string {
  const created = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  const diffMs = Math.max(0, now.getTime() - created.getTime());
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) {
    const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
    return `${mins}m`;
  }
  if (diffHours < 24) return `${diffHours}h`;
  const days = Math.floor(diffHours / 24);
  return `${days}d`;
}

export function resolveDateRange(
  preset: DatePreset,
  customFrom?: string,
  customTo?: string,
  now: Date = new Date()
): { from: Date | null; to: Date | null } {
  switch (preset) {
    case "today":
      return { from: startOfDay(now), to: endOfDay(now) };
    case "yesterday": {
      const y = subDays(now, 1);
      return { from: startOfDay(y), to: endOfDay(y) };
    }
    case "last_7_days":
      return { from: startOfDay(subDays(now, 6)), to: endOfDay(now) };
    case "last_30_days":
      return { from: startOfDay(subDays(now, 29)), to: endOfDay(now) };
    case "this_month":
      return { from: startOfMonth(now), to: endOfDay(now) };
    case "last_month": {
      const prev = subMonths(now, 1);
      return { from: startOfMonth(prev), to: endOfMonth(prev) };
    }
    case "custom": {
      const parsedFrom = customFrom ? new Date(`${customFrom}T00:00:00`) : null;
      const parsedTo = customTo ? new Date(`${customTo}T23:59:59`) : null;
      return {
        from:
          parsedFrom && !Number.isNaN(parsedFrom.getTime())
            ? startOfDay(parsedFrom)
            : null,
        to:
          parsedTo && !Number.isNaN(parsedTo.getTime())
            ? endOfDay(parsedTo)
            : null,
      };
    }
    case "all":
    default:
      return { from: null, to: null };
  }
}
