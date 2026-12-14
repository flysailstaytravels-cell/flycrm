"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isSameDay,
  isSameMonth,
  isToday,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES_STEP_5 = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function parsePickerValue(raw: string, showTime: boolean): Date | null {
  if (!raw) return null;
  const [datePart, timePart] = raw.split("T");
  if (!datePart) return null;
  if (showTime && !raw.includes("T")) return null;
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = showTime
    ? (timePart || "10:00").split(":").map(Number)
    : [0, 0];
  if (
    !Number.isFinite(y) ||
    !Number.isFinite(m) ||
    !Number.isFinite(d) ||
    !Number.isFinite(hh) ||
    !Number.isFinite(mm)
  ) {
    return null;
  }
  const dt = new Date(y, m - 1, d, hh, mm, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatPickerValue(dt: Date, showTime: boolean): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const dateStr = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(
    dt.getDate()
  )}`;
  if (!showTime) return dateStr;
  return `${dateStr}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export function DateTimePicker({
  value,
  onChange,
  showTime = true,
  disableFuture = false,
  required = false,
  placeholder,
  className = "",
  triggerClassName = "",
  "aria-label": ariaLabel = "Date and time",
}: {
  value: string;
  onChange: (nextValue: string) => void;
  showTime?: boolean;
  disableFuture?: boolean;
  required?: boolean;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const parsedValue = useMemo(
    () => parsePickerValue(value, showTime),
    [value, showTime]
  );
  const [viewMonth, setViewMonth] = useState<Date>(
    () => parsedValue ?? new Date()
  );
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null
  );

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const popWidth = Math.min(showTime ? 410 : 292, window.innerWidth - 24);
      const popHeight = showTime ? 365 : 340;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openAbove = spaceBelow < popHeight && rect.top > popHeight;

      const top = openAbove
        ? Math.max(12, rect.top - popHeight - 8)
        : Math.min(window.innerHeight - popHeight - 12, rect.bottom + 8);
      const left = Math.max(
        12,
        Math.min(rect.left, window.innerWidth - popWidth - 12)
      );
      setCoords({ top, left });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, showTime]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(viewMonth);
    const monthEnd = endOfMonth(viewMonth);
    return eachDayOfInterval({
      start: startOfWeek(monthStart, { weekStartsOn: 0 }),
      end: endOfWeek(monthEnd, { weekStartsOn: 0 }),
    });
  }, [viewMonth]);

  // Base date/time parts when editing date or time individually
  const activeDate = parsedValue ?? new Date();
  const hours24 = parsedValue ? parsedValue.getHours() : 10;
  const minutesVal = parsedValue ? parsedValue.getMinutes() : 0;
  const isPm = hours24 >= 12;
  const hour12 = hours24 % 12 === 0 ? 12 : hours24 % 12;

  const minuteOptions = useMemo(() => {
    if (MINUTES_STEP_5.includes(minutesVal)) return MINUTES_STEP_5;
    return [...MINUTES_STEP_5, minutesVal].sort((a, b) => a - b);
  }, [minutesVal]);

  const todayStart = startOfDay(new Date());
  const currentMonthStart = startOfMonth(todayStart);
  const canGoNextMonth =
    !disableFuture ||
    isAfter(currentMonthStart, startOfMonth(viewMonth));

  function commitDateTime(next: Date) {
    onChange(formatPickerValue(next, showTime));
  }

  function handleSelectDay(day: Date) {
    if (disableFuture && isAfter(startOfDay(day), todayStart)) {
      return;
    }
    const next = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      hours24,
      minutesVal,
      0,
      0
    );
    commitDateTime(next);
    if (!isSameMonth(day, viewMonth)) {
      setViewMonth(day);
    }
    if (!showTime) {
      setOpen(false);
    }
  }

  function handleSelectHour(h12: number) {
    const base = parsedValue ?? new Date();
    const next24 = isPm ? (h12 === 12 ? 12 : h12 + 12) : h12 === 12 ? 0 : h12;
    const next = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      next24,
      minutesVal,
      0,
      0
    );
    commitDateTime(next);
  }

  function handleSelectMinute(mm: number) {
    const base = parsedValue ?? new Date();
    const next = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      hours24,
      mm,
      0,
      0
    );
    commitDateTime(next);
  }

  function handleToggleMeridiem(targetPm: boolean) {
    if (targetPm === isPm && parsedValue) return;
    const base = parsedValue ?? new Date();
    let next24 = hours24;
    if (targetPm && next24 < 12) next24 += 12;
    if (!targetPm && next24 >= 12) next24 -= 12;
    const next = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      next24,
      minutesVal,
      0,
      0
    );
    commitDateTime(next);
  }

  function handlePickToday() {
    const now = new Date();
    const next = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      parsedValue ? hours24 : 10,
      parsedValue ? minutesVal : 0,
      0,
      0
    );
    setViewMonth(next);
    commitDateTime(next);
    if (!showTime) {
      setOpen(false);
    }
  }

  const resolvedPlaceholder =
    placeholder ?? (showTime ? "Select date & time" : "Select date");
  const displayLabel = parsedValue
    ? format(parsedValue, showTime ? "dd MMM yyyy, hh:mm a" : "dd MMM yyyy")
    : resolvedPlaceholder;

  const popoverNode =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {open && coords ? (
              <motion.div
                ref={popoverRef}
                initial={{ opacity: 0, scale: 0.97, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: -4 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                style={{ top: coords.top, left: coords.left }}
                className={cn(
                  "fixed z-[140] max-w-[calc(100vw-24px)] rounded-2xl bg-white border border-neutral-200 shadow-2xl overflow-hidden text-neutral-900",
                  showTime ? "w-[410px]" : "w-[292px]"
                )}
                role="dialog"
                aria-label={showTime ? "Choose date and time" : "Choose date"}
              >
                {/* Top Header */}
                <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between gap-2 bg-neutral-50/70">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewMonth((m) => subMonths(m, 1))}
                      aria-label="Previous month"
                      className="w-7 h-7 rounded-full border border-neutral-200 bg-white hover:bg-neutral-100 flex items-center justify-center text-neutral-700 transition cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-bold tracking-tight text-neutral-950 min-w-[126px] text-center">
                      {format(viewMonth, "MMMM yyyy")}
                    </span>
                    <button
                      type="button"
                      disabled={!canGoNextMonth}
                      onClick={() => {
                        if (canGoNextMonth) {
                          setViewMonth((m) => addMonths(m, 1));
                        }
                      }}
                      aria-label="Next month"
                      className={cn(
                        "w-7 h-7 rounded-full border border-neutral-200 bg-white flex items-center justify-center text-neutral-700 transition",
                        canGoNextMonth
                          ? "hover:bg-neutral-100 cursor-pointer"
                          : "opacity-30 cursor-not-allowed"
                      )}
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {showTime ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0c0c0e] text-white font-mono text-[11px] font-bold">
                      <Clock className="w-3 h-3 text-[#80ff2e]" />
                      {String(hour12).padStart(2, "0")}:
                      {String(minutesVal).padStart(2, "0")} {isPm ? "PM" : "AM"}
                    </span>
                  ) : null}
                </div>

                {/* Calendar Grid + Time Columns */}
                <div className="flex flex-col sm:flex-row">
                  {/* Calendar Month Grid */}
                  <div className="flex-1 p-3.5">
                    <div className="grid grid-cols-7 mb-1.5">
                      {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                        <div
                          key={d}
                          className="h-7 flex items-center justify-center font-mono text-[10px] font-bold uppercase text-neutral-400"
                        >
                          {d}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-0.5">
                      {calendarDays.map((day) => {
                        const inMonth = isSameMonth(day, viewMonth);
                        const selected = parsedValue
                          ? isSameDay(day, parsedValue)
                          : false;
                        const today = isToday(day);
                        const isDisabled =
                          disableFuture && isAfter(startOfDay(day), todayStart);
                        return (
                          <button
                            key={day.toISOString()}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => handleSelectDay(day)}
                            className={cn(
                              "h-8 w-full rounded-xl text-xs font-medium flex items-center justify-center transition",
                              isDisabled
                                ? "text-neutral-200 cursor-not-allowed"
                                : selected
                                ? "bg-[#0c0c0e] text-white font-bold shadow-sm cursor-pointer"
                                : today
                                ? "ring-1 ring-[#6b39f4]/50 text-[#6b39f4] font-bold hover:bg-violet-50 cursor-pointer"
                                : inMonth
                                ? "text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                                : "text-neutral-300 hover:bg-neutral-50 cursor-pointer"
                            )}
                          >
                            {format(day, "d")}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time Picker Column */}
                  {showTime ? (
                    <div className="sm:w-[148px] border-t sm:border-t-0 sm:border-l border-neutral-100 bg-neutral-50/50 p-3 flex flex-col gap-2">
                      <div className="grid grid-cols-2 bg-white p-0.5 rounded-full border border-neutral-200">
                        <button
                          type="button"
                          onClick={() => handleToggleMeridiem(false)}
                          className={cn(
                            "py-1 rounded-full font-mono text-[11px] font-bold transition cursor-pointer",
                            !isPm
                              ? "bg-[#0c0c0e] text-white"
                              : "text-neutral-500 hover:text-black"
                          )}
                        >
                          AM
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleMeridiem(true)}
                          className={cn(
                            "py-1 rounded-full font-mono text-[11px] font-bold transition cursor-pointer",
                            isPm
                              ? "bg-[#0c0c0e] text-white"
                              : "text-neutral-500 hover:text-black"
                          )}
                        >
                          PM
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 flex-1">
                        <div className="max-h-[188px] overflow-y-auto pr-0.5 space-y-0.5">
                          {HOURS_12.map((h) => {
                            const active = parsedValue
                              ? hour12 === h
                              : h === 10;
                            return (
                              <button
                                key={h}
                                type="button"
                                onClick={() => handleSelectHour(h)}
                                className={cn(
                                  "w-full h-7 rounded-lg font-mono text-xs font-semibold transition cursor-pointer",
                                  active
                                    ? "bg-[#6b39f4] text-white font-bold shadow-2xs"
                                    : "text-neutral-700 hover:bg-white"
                                )}
                              >
                                {String(h).padStart(2, "0")}
                              </button>
                            );
                          })}
                        </div>

                        <div className="max-h-[188px] overflow-y-auto pr-0.5 space-y-0.5">
                          {minuteOptions.map((m) => {
                            const active = parsedValue
                              ? minutesVal === m
                              : m === 0;
                            return (
                              <button
                                key={m}
                                type="button"
                                onClick={() => handleSelectMinute(m)}
                                className={cn(
                                  "w-full h-7 rounded-lg font-mono text-xs font-semibold transition cursor-pointer",
                                  active
                                    ? "bg-[#6b39f4] text-white font-bold shadow-2xs"
                                    : "text-neutral-700 hover:bg-white"
                                )}
                              >
                                {String(m).padStart(2, "0")}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Footer Actions */}
                <div className="px-3.5 py-2.5 border-t border-neutral-100 bg-neutral-50/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onChange("");
                        setOpen(false);
                      }}
                      className="text-xs font-semibold text-neutral-500 hover:text-rose-600 transition cursor-pointer"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={handlePickToday}
                      className="text-xs font-semibold text-[#6b39f4] hover:text-[#5526d6] transition cursor-pointer"
                    >
                      Today
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!parsedValue) {
                        handleSelectDay(activeDate);
                      }
                      setOpen(false);
                    }}
                    className="px-4 py-1.5 rounded-full bg-[#0c0c0e] hover:bg-neutral-800 text-white text-xs font-bold transition cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div className={cn("relative w-full", className)}>
      {/* Native focusable hidden input to preserve HTML form `required` validation */}
      <input
        type="text"
        tabIndex={-1}
        required={required}
        value={value}
        onChange={() => {}}
        aria-hidden="true"
        className="absolute inset-0 opacity-0 pointer-events-none -z-10"
      />
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!open && parsedValue) {
            setViewMonth(
              disableFuture && isAfter(startOfDay(parsedValue), todayStart)
                ? todayStart
                : parsedValue
            );
          }
          setOpen((v) => !v);
        }}
        aria-label={ariaLabel}
        aria-expanded={open}
        className={cn(
          "h-10 w-full rounded-xl border bg-white px-3.5 text-sm flex items-center justify-between gap-2 text-left transition cursor-pointer",
          open
            ? "border-neutral-900 ring-2 ring-neutral-900/15"
            : "border-neutral-200 hover:border-neutral-300",
          parsedValue ? "text-neutral-900 font-medium" : "text-neutral-400",
          triggerClassName
        )}
      >
        <span className="truncate">{displayLabel}</span>
        <span className="flex items-center gap-1 shrink-0">
          {value && !required ? (
            <span
              role="button"
              tabIndex={-1}
              aria-label={showTime ? "Clear date and time" : "Clear date"}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="p-0.5 rounded-md text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          ) : null}
          <Calendar className="w-3.5 h-3.5 text-neutral-400" />
        </span>
      </button>
      {popoverNode}
    </div>
  );
}

export function DatePicker(
  props: Omit<React.ComponentProps<typeof DateTimePicker>, "showTime">
) {
  return <DateTimePicker {...props} showTime={false} />;
}
