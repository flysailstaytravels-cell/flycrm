"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Phone,
  XCircle,
} from "lucide-react";
import {
  cancelFollowUpAction,
  completeFollowUpAction,
  updateFollowUpAction,
} from "@/actions/follow-ups";
import { bucketFollowUps } from "@/lib/reports/metrics";
import { formatDateTimeInTz } from "@/lib/utils/format";
import {
  Button,
  Card,
  EmptyState,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { DateTimePicker } from "@/components/ui/DateTimePicker";
import { Modal } from "@/components/ui/modal";
import type {
  FollowUpWithRelations,
  LeadStatusConfig,
  UserRole,
} from "@/types/database";

type BucketKey =
  | "overdue"
  | "dueToday"
  | "dueTomorrow"
  | "next7Days"
  | "completedRecently";

export function FollowUpsWorkspace({
  role,
  followUps,
  statuses,
  timezone,
}: {
  role: UserRole;
  followUps: FollowUpWithRelations[];
  statuses: LeadStatusConfig[];
  timezone: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<BucketKey>("dueToday");

  const [rescheduleTarget, setRescheduleTarget] =
    useState<FollowUpWithRelations | null>(null);
  const [rescheduleAt, setRescheduleAt] = useState("");
  const [completeTarget, setCompleteTarget] =
    useState<FollowUpWithRelations | null>(null);
  const [outcome, setOutcome] = useState("");

  const buckets = useMemo(() => bucketFollowUps(followUps), [followUps]);
  const statusColorMap = useMemo(
    () => new Map(statuses.map((s) => [s.name, s.color])),
    [statuses]
  );

  const tabs: { key: BucketKey; label: string; count: number; warn?: boolean }[] = [
    { key: "overdue", label: "Overdue", count: buckets.overdue.length, warn: true },
    { key: "dueToday", label: "Due Today", count: buckets.dueToday.length },
    { key: "dueTomorrow", label: "Due Tomorrow", count: buckets.dueTomorrow.length },
    { key: "next7Days", label: "Next 7 Days", count: buckets.next7Days.length },
    {
      key: "completedRecently",
      label: "Completed Recently",
      count: buckets.completedRecently.length,
    },
  ];

  const items = buckets[activeTab];
  const leadBase = role === "admin" ? "/admin/leads" : "/employee/leads";

  function openReschedule(fu: FollowUpWithRelations) {
    setRescheduleTarget(fu);
    const dt = new Date(fu.follow_up_at);
    const pad = (n: number) => String(n).padStart(2, "0");
    setRescheduleAt(
      `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
        dt.getHours()
      )}:${pad(dt.getMinutes())}`
    );
  }

  function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleAt) return;
    startTransition(async () => {
      const res = await updateFollowUpAction({
        followUpId: rescheduleTarget.id,
        title: rescheduleTarget.title,
        followUpType: rescheduleTarget.follow_up_type,
        followUpAt: rescheduleAt,
        message: rescheduleTarget.message,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to reschedule");
        return;
      }
      toast.success("Follow-up rescheduled");
      setRescheduleTarget(null);
      router.refresh();
    });
  }

  function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    if (!completeTarget) return;
    startTransition(async () => {
      const res = await completeFollowUpAction({
        followUpId: completeTarget.id,
        outcome,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to complete");
        return;
      }
      toast.success("Follow-up completed");
      setCompleteTarget(null);
      setOutcome("");
      router.refresh();
    });
  }

  function handleCancel(id: string) {
    startTransition(async () => {
      const res = await cancelFollowUpAction({ followUpId: id });
      if (!res.success) {
        toast.error(res.error ?? "Failed to cancel");
        return;
      }
      toast.success("Follow-up cancelled");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-neutral-950">
          {role === "admin" ? "Follow-ups Queue" : "My Follow-ups"}
        </h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          Track overdue, today&apos;s, upcoming, and recently completed follow-ups.
        </p>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap gap-1.5 bg-neutral-100 p-1.5 rounded-full border border-neutral-200/80">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                active
                  ? "bg-[#0c0c0e] text-white shadow-2xs"
                  : "text-neutral-600 hover:text-black hover:bg-white"
              }`}
            >
              {tab.warn && tab.count > 0 && !active ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              ) : null}
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                  active
                    ? "bg-white/20 text-white"
                    : tab.warn && tab.count > 0
                    ? "bg-amber-100 text-amber-800"
                    : "bg-neutral-200/70 text-neutral-700"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Items List */}
      <Card className="divide-y divide-slate-100">
        {items.length === 0 ? (
          <EmptyState
            icon={<Clock className="w-6 h-6" />}
            title="Nothing in this queue"
            description="No follow-ups match this time window."
          />
        ) : (
          items.map((fu) => {
            const isOverdue = activeTab === "overdue";
            const leadStatus = fu.lead?.status ?? "New";
            return (
              <div
                key={fu.id}
                className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isOverdue ? "bg-amber-50/40" : ""
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`${leadBase}/${fu.lead_id}`}
                      className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {fu.lead?.name ?? "Lead"}
                    </Link>
                    <StatusBadge
                      status={leadStatus}
                      color={statusColorMap.get(leadStatus) ?? "#6366f1"}
                    />
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                      {fu.follow_up_type}
                    </span>
                    {isOverdue ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                        Overdue
                      </span>
                    ) : null}
                  </div>

                  <p className="text-sm font-medium text-slate-800">{fu.title}</p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" />
                      {fu.lead?.phone ?? "—"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="w-3.5 h-3.5" />
                      {formatDateTimeInTz(fu.follow_up_at, timezone)}
                    </span>
                    {role === "admin" && fu.assignee ? (
                      <span>Assigned: {fu.assignee.full_name}</span>
                    ) : null}
                  </div>

                  {fu.message ? (
                    <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200/60 mt-1">
                      {fu.message}
                    </p>
                  ) : null}
                  {fu.outcome ? (
                    <p className="text-xs text-emerald-700 font-medium">
                      Outcome: {fu.outcome}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link href={`${leadBase}/${fu.lead_id}`}>
                    <Button size="sm" variant="outline">
                      Open Lead
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                  {fu.status === "Pending" ? (
                    <>
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => setCompleteTarget(fu)}
                        disabled={isPending}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Complete
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openReschedule(fu)}
                        disabled={isPending}
                      >
                        Reschedule
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleCancel(fu.id)}
                        disabled={isPending}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </Card>

      {/* Complete Modal */}
      <Modal
        open={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        title="Mark Follow-up Completed"
        description={completeTarget?.title}
      >
        <form onSubmit={handleComplete} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Outcome / Notes
            </label>
            <Textarea
              rows={3}
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="Summary of the interaction..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCompleteTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="success" disabled={isPending}>
              Complete Follow-up
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Follow-up"
        description={rescheduleTarget?.title}
      >
        <form onSubmit={handleReschedule} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              New Date & Time *
            </label>
            <DateTimePicker
              required
              value={rescheduleAt}
              onChange={setRescheduleAt}
              aria-label="New follow-up date and time"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              Save New Time
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
