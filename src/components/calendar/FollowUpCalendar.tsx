"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import { toast } from "sonner";
import {
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  XCircle,
} from "lucide-react";
import {
  cancelFollowUpAction,
  completeFollowUpAction,
  createFollowUpAction,
  updateFollowUpAction,
} from "@/actions/follow-ups";
import { formatDateTimeInTz } from "@/lib/utils/format";
import { Button, Card, Input, Select, Textarea } from "@/components/ui/primitives";
import { DateTimePicker } from "@/components/ui/DateTimePicker";
import { Modal } from "@/components/ui/modal";
import type {
  FollowUpType,
  FollowUpWithRelations,
  LeadStatusConfig,
  LeadWithAssignee,
  Profile,
  UserRole,
} from "@/types/database";

export function FollowUpCalendar({
  role,
  followUps,
  leads,
  employees,
  statuses,
  sources,
  timezone,
}: {
  role: UserRole;
  followUps: FollowUpWithRelations[];
  leads: LeadWithAssignee[];
  employees: Profile[];
  statuses: LeadStatusConfig[];
  sources: string[];
  timezone: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [empFilter, setEmpFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [selectedEvent, setSelectedEvent] = useState<FollowUpWithRelations | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    leadId: leads[0]?.id ?? "",
    title: "Follow-up call",
    followUpType: "Call" as FollowUpType,
    followUpAt: "",
    message: "",
  });

  const [rescheduleAt, setRescheduleAt] = useState("");
  const [outcome, setOutcome] = useState("");

  const filtered = useMemo(() => {
    return followUps.filter((f) => {
      if (role === "admin" && empFilter !== "all" && f.assigned_to !== empFilter) {
        return false;
      }
      if (typeFilter !== "all" && f.follow_up_type !== typeFilter) return false;
      if (statusFilter !== "all" && f.lead?.status !== statusFilter) return false;
      if (sourceFilter !== "all" && f.lead?.source !== sourceFilter) return false;
      return true;
    });
  }, [followUps, role, empFilter, typeFilter, statusFilter, sourceFilter]);

  const events = useMemo(() => {
    const now = Date.now();
    return filtered.map((f) => {
      const overdue =
        f.status === "Pending" && new Date(f.follow_up_at).getTime() < now;
      let bg = "#eef2ff";
      let border = "#6366f1";
      let text = "#312e81";

      if (f.status === "Completed") {
        bg = "#ecfdf5";
        border = "#10b981";
        text = "#065f46";
      } else if (f.status === "Cancelled") {
        bg = "#f1f5f9";
        border = "#94a3b8";
        text = "#475569";
      } else if (overdue) {
        bg = "#fffbeb";
        border = "#f59e0b";
        text = "#92400e";
      }

      return {
        id: f.id,
        title: `${f.lead?.name ?? "Lead"} — ${f.follow_up_type}: ${f.title}`,
        start: f.follow_up_at,
        backgroundColor: bg,
        borderColor: border,
        textColor: text,
        extendedProps: { followUp: f },
      };
    });
  }, [filtered]);

  const leadBase = role === "admin" ? "/admin/leads" : "/employee/leads";

  function handleCreateFollowUp(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createFollowUpAction(newForm);
      if (!res.success) {
        toast.error(res.error ?? "Failed to schedule follow-up");
        return;
      }
      toast.success("Follow-up added to calendar");
      setCreateOpen(false);
      setNewForm({ ...newForm, message: "", followUpAt: "" });
      router.refresh();
    });
  }

  function handleComplete() {
    if (!selectedEvent) return;
    startTransition(async () => {
      const res = await completeFollowUpAction({
        followUpId: selectedEvent.id,
        outcome,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to complete follow-up");
        return;
      }
      toast.success("Follow-up completed");
      setSelectedEvent(null);
      setOutcome("");
      router.refresh();
    });
  }

  function handleReschedule() {
    if (!selectedEvent || !rescheduleAt) return;
    startTransition(async () => {
      const res = await updateFollowUpAction({
        followUpId: selectedEvent.id,
        title: selectedEvent.title,
        followUpType: selectedEvent.follow_up_type,
        followUpAt: rescheduleAt,
        message: selectedEvent.message,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to reschedule");
        return;
      }
      toast.success("Follow-up rescheduled");
      setSelectedEvent(null);
      router.refresh();
    });
  }

  function handleCancel() {
    if (!selectedEvent) return;
    startTransition(async () => {
      const res = await cancelFollowUpAction({
        followUpId: selectedEvent.id,
        cancelReason: "Cancelled from calendar",
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to cancel");
        return;
      }
      toast.success("Follow-up cancelled");
      setSelectedEvent(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-neutral-950">
            {role === "admin" ? "Lead Follow-up Calendar" : "My Follow-up Calendar"}
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Schedule callbacks, manage daily follow-ups, and stay ahead of overdue leads.
          </p>
        </div>

        <Button
          onClick={() => setCreateOpen(true)}
          disabled={leads.length === 0}
        >
          <CalendarPlus className="w-4 h-4" />
          Schedule Follow-up
        </Button>
      </div>

      {/* Filters & Legend */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {role === "admin" ? (
            <Select value={empFilter} onChange={(e) => setEmpFilter(e.target.value)}>
              <option value="all">All Employees</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.full_name}
                </option>
              ))}
            </Select>
          ) : null}

          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">All Types</option>
            <option value="Call">Call</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Email">Email</option>
            <option value="Meeting">Meeting</option>
            <option value="Other">Other</option>
          </Select>

          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Lead Statuses</option>
            {statuses.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </Select>

          <Select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
            <option value="all">All Sources</option>
            {sources.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Due / Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Overdue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Cancelled
          </span>
        </div>
      </Card>

      {/* Calendar */}
      <Card className="p-3 sm:p-6 overflow-hidden">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay,listWeek",
          }}
          buttonText={{
            today: "Today",
            month: "Month",
            week: "Week",
            day: "Day",
            list: "Agenda",
          }}
          dayMaxEventRows={3}
          height="auto"
          events={events}
          dateClick={(info) => {
            if (leads.length === 0) return;
            setNewForm((prev) => ({
              ...prev,
              followUpAt: `${info.dateStr.slice(0, 10)}T10:00`,
            }));
            setCreateOpen(true);
          }}
          eventClick={(info) => {
            const fu = info.event.extendedProps.followUp as FollowUpWithRelations;
            setSelectedEvent(fu);
            const dt = new Date(fu.follow_up_at);
            const pad = (n: number) => String(n).padStart(2, "0");
            setRescheduleAt(
              `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
                dt.getHours()
              )}:${pad(dt.getMinutes())}`
            );
          }}
        />
      </Card>

      {/* Event Detail Modal */}
      <Modal
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title ?? "Follow-up"}
        description={
          selectedEvent
            ? `${selectedEvent.lead?.name ?? "Lead"} • ${selectedEvent.follow_up_type}`
            : undefined
        }
      >
        {selectedEvent ? (
          <div className="space-y-4 text-sm">
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/70 space-y-1 text-xs">
              <p>
                <span className="text-slate-500">Scheduled:</span>{" "}
                <span className="font-semibold text-slate-900">
                  {formatDateTimeInTz(selectedEvent.follow_up_at, timezone)}
                </span>
              </p>
              <p>
                <span className="text-slate-500">Status:</span>{" "}
                <span className="font-semibold text-slate-900">
                  {selectedEvent.status}
                </span>
              </p>
              {selectedEvent.assignee ? (
                <p>
                  <span className="text-slate-500">Employee:</span>{" "}
                  <span className="font-semibold text-slate-900">
                    {selectedEvent.assignee.full_name}
                  </span>
                </p>
              ) : null}
              {selectedEvent.message ? (
                <p className="pt-1 text-slate-700">{selectedEvent.message}</p>
              ) : null}
            </div>

            <Link href={`${leadBase}/${selectedEvent.lead_id}`} className="block">
              <Button variant="outline" className="w-full">
                Open Lead Details
                <ExternalLink className="w-4 h-4" />
              </Button>
            </Link>

            {selectedEvent.status === "Pending" ? (
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Completion Outcome (optional)
                  </label>
                  <Input
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                    placeholder="Notes on call/meeting outcome..."
                  />
                </div>
                <Button
                  variant="success"
                  onClick={handleComplete}
                  disabled={isPending}
                  className="w-full"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Mark Completed
                </Button>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                  <DateTimePicker
                    value={rescheduleAt}
                    onChange={setRescheduleAt}
                    aria-label="Reschedule date and time"
                    className="sm:col-span-2"
                  />
                  <Button
                    variant="outline"
                    onClick={handleReschedule}
                    disabled={isPending}
                  >
                    Reschedule
                  </Button>
                </div>

                <Button
                  variant="ghost"
                  onClick={handleCancel}
                  disabled={isPending}
                  className="w-full text-rose-600 hover:bg-rose-50"
                >
                  <XCircle className="w-4 h-4" />
                  Cancel Follow-up
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {/* Schedule Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Follow-up"
      >
        <form onSubmit={handleCreateFollowUp} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lead *
            </label>
            <Select
              value={newForm.leadId}
              onChange={(e) => setNewForm({ ...newForm, leadId: e.target.value })}
              required
            >
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.phone})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Title *
            </label>
            <Input
              required
              value={newForm.title}
              onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Type
              </label>
              <Select
                value={newForm.followUpType}
                onChange={(e) =>
                  setNewForm({
                    ...newForm,
                    followUpType: e.target.value as FollowUpType,
                  })
                }
              >
                <option value="Call">Call</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Email">Email</option>
                <option value="Meeting">Meeting</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date & Time *
              </label>
              <DateTimePicker
                required
                value={newForm.followUpAt}
                onChange={(val) =>
                  setNewForm({ ...newForm, followUpAt: val })
                }
                aria-label="Follow-up date and time"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Message / Note
            </label>
            <Textarea
              rows={3}
              value={newForm.message}
              onChange={(e) => setNewForm({ ...newForm, message: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              Save Follow-up
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
