"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  Info,
  Mail,
  MessageSquarePlus,
  Phone,
  RotateCcw,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  addLeadNoteAction,
  archiveLeadAction,
  assignLeadsAction,
  changeLeadStatusAction,
  restoreLeadAction,
  softDeleteLeadNoteAction,
  updateLeadAction,
} from "@/actions/leads";
import {
  cancelFollowUpAction,
  completeFollowUpAction,
  createFollowUpAction,
  updateFollowUpAction,
} from "@/actions/follow-ups";
import { formatDateTimeInTz } from "@/lib/utils/format";
import {
  Button,
  Card,
  Input,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { DateTimePicker } from "@/components/ui/DateTimePicker";
import { Modal } from "@/components/ui/modal";
import { SourceSheetFields } from "@/components/leads/SourceSheetFields";
import { WonCelebration } from "@/components/leads/WonCelebration";
import type {
  ActivityLog,
  FollowUpType,
  FollowUpWithRelations,
  LeadNote,
  LeadStatusConfig,
  LeadStatusHistory,
  LeadWithAssignee,
  NoteType,
  Profile,
  UserRole,
} from "@/types/database";

export function LeadDetailView({
  role,
  currentUserId,
  lead,
  followUps,
  notes,
  statusHistory,
  activityLogs,
  statuses,
  employees,
  timezone,
  celebrateOnWon,
}: {
  role: UserRole;
  currentUserId: string;
  lead: LeadWithAssignee;
  followUps: FollowUpWithRelations[];
  notes: LeadNote[];
  statusHistory: LeadStatusHistory[];
  activityLogs: ActivityLog[];
  statuses: LeadStatusConfig[];
  employees: Profile[];
  timezone: string;
  celebrateOnWon: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [wonCelebrationOpen, setWonCelebrationOpen] = useState(false);

  // Edit Lead Modal
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: lead.name,
    phone: lead.phone,
    email: lead.email ?? "",
    company: lead.company ?? "",
    campaign: lead.campaign ?? "",
    platform: lead.platform ?? "",
    message: lead.message ?? "",
    notes: lead.notes ?? "",
  });

  // Add Note Form
  const [noteBody, setNoteBody] = useState("");
  const [noteType, setNoteType] = useState<NoteType>("internal_note");
  const [noteOutcome, setNoteOutcome] = useState("");

  // Schedule Follow-up Form
  const [fuModalOpen, setFuModalOpen] = useState(false);
  const [editingFollowUpId, setEditingFollowUpId] = useState<string | null>(null);
  const [fuTitle, setFuTitle] = useState("Call lead");
  const [fuType, setFuType] = useState<FollowUpType>("Call");
  const [fuAt, setFuAt] = useState("");
  const [fuMsg, setFuMsg] = useState("");

  // Complete Follow-up outcome modal
  const [completingFuId, setCompletingFuId] = useState<string | null>(null);
  const [completionOutcome, setCompletionOutcome] = useState("");

  const activeStatuses = useMemo(
    () => statuses.filter((s) => s.is_active),
    [statuses]
  );
  const statusColor =
    statuses.find((s) => s.name === lead.status)?.color ?? "#6366f1";
  const backHref = role === "admin" ? "/admin/leads" : "/employee/leads";

  function handleStatusChange(newStatus: string) {
    startTransition(async () => {
      const res = await changeLeadStatusAction({ leadId: lead.id, newStatus });
      if (!res.success || !res.data) {
        toast.error(res.error ?? "Status change failed");
        return;
      }
      toast.success(`Lead moved to '${newStatus}'`);
      if (res.data.celebrateWon && celebrateOnWon) {
        setWonCelebrationOpen(true);
      }
      router.refresh();
    });
  }

  function handleAssignChange(assignedTo: string) {
    startTransition(async () => {
      const res = await assignLeadsAction({
        leadIds: [lead.id],
        assignedTo: assignedTo || null,
      });
      if (!res.success) {
        toast.error(res.error ?? "Assignment failed");
        return;
      }
      toast.success("Assignment updated");
      router.refresh();
    });
  }

  function handleSaveLeadEdit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateLeadAction({
        leadId: lead.id,
        ...editForm,
      });
      if (!res.success) {
        toast.error(res.error ?? "Update failed");
        return;
      }
      toast.success("Lead details saved");
      setEditOpen(false);
      router.refresh();
    });
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteBody.trim()) return;
    startTransition(async () => {
      const res = await addLeadNoteAction({
        leadId: lead.id,
        body: noteBody,
        noteType,
        outcome: noteOutcome || null,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to save note");
        return;
      }
      toast.success("Note recorded in timeline");
      setNoteBody("");
      setNoteOutcome("");
      router.refresh();
    });
  }

  function openNewFollowUp() {
    setEditingFollowUpId(null);
    setFuTitle("Follow-up call");
    setFuType("Call");
    setFuAt("");
    setFuMsg("");
    setFuModalOpen(true);
  }

  function openEditFollowUp(fu: FollowUpWithRelations) {
    setEditingFollowUpId(fu.id);
    setFuTitle(fu.title);
    setFuType(fu.follow_up_type);
    // Format ISO to local datetime-local input value
    const dt = new Date(fu.follow_up_at);
    const pad = (n: number) => String(n).padStart(2, "0");
    const localStr = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(
      dt.getDate()
    )}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
    setFuAt(localStr);
    setFuMsg(fu.message ?? "");
    setFuModalOpen(true);
  }

  function handleSaveFollowUp(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = editingFollowUpId
        ? await updateFollowUpAction({
            followUpId: editingFollowUpId,
            title: fuTitle,
            followUpType: fuType,
            followUpAt: fuAt,
            message: fuMsg,
          })
        : await createFollowUpAction({
            leadId: lead.id,
            title: fuTitle,
            followUpType: fuType,
            followUpAt: fuAt,
            message: fuMsg,
          });

      if (!res.success) {
        toast.error(res.error ?? "Could not save follow-up");
        return;
      }
      toast.success(editingFollowUpId ? "Follow-up rescheduled" : "Follow-up scheduled");
      setFuModalOpen(false);
      router.refresh();
    });
  }

  function handleCompleteFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!completingFuId) return;
    startTransition(async () => {
      const res = await completeFollowUpAction({
        followUpId: completingFuId,
        outcome: completionOutcome,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to complete follow-up");
        return;
      }
      toast.success("Follow-up marked completed");
      setCompletingFuId(null);
      setCompletionOutcome("");
      router.refresh();
    });
  }

  function handleCancelFollowUp(followUpId: string) {
    startTransition(async () => {
      const res = await cancelFollowUpAction({
        followUpId,
        cancelReason: "Cancelled from lead detail",
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to cancel follow-up");
        return;
      }
      toast.success("Follow-up cancelled");
      router.refresh();
    });
  }

  function handleArchiveToggle() {
    startTransition(async () => {
      const res = lead.is_archived
        ? await restoreLeadAction(lead.id)
        : await archiveLeadAction(lead.id);
      if (!res.success) {
        toast.error(res.error ?? "Action failed");
        return;
      }
      toast.success(lead.is_archived ? "Lead restored" : "Lead archived");
      router.push(backHref);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Link href={backHref}>
            <Button variant="outline" size="sm" aria-label="Back to leads">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-neutral-950">
                {lead.name}
              </h1>
              <StatusBadge status={lead.status} color={statusColor} />
              {lead.is_archived ? (
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-700">
                  Archived
                </span>
              ) : null}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Source: <span className="font-medium text-slate-700">{lead.source}</span>
              {lead.campaign ? ` • Campaign: ${lead.campaign}` : ""}
              {lead.platform ? ` • Platform: ${lead.platform}` : ""}
              {lead.external_id ? ` • Sheet ID: ${lead.external_id}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Edit3 className="w-3.5 h-3.5" />
            Edit Lead
          </Button>
          <Button size="sm" onClick={openNewFollowUp}>
            <CalendarClock className="w-3.5 h-3.5" />
            Add Follow-up
          </Button>
          {role === "admin" ? (
            <Button
              variant={lead.is_archived ? "outline" : "danger"}
              size="sm"
              disabled={isPending}
              onClick={handleArchiveToggle}
            >
              {lead.is_archived ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore
                </>
              ) : (
                <>
                  <Archive className="w-3.5 h-3.5" />
                  Archive
                </>
              )}
            </Button>
          ) : null}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Core Lead Info & Controls */}
          <Card className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Lead Status
                </label>
                <Select
                  value={lead.status}
                  disabled={isPending}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  {activeStatuses.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>

              {role === "admin" ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Assigned Employee
                  </label>
                  <Select
                    value={lead.assigned_to ?? ""}
                    disabled={isPending}
                    onChange={(e) => handleAssignChange(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {employees
                      .filter((emp) => emp.is_active || emp.id === lead.assigned_to)
                      .map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name}
                        </option>
                      ))}
                  </Select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Assigned To
                  </label>
                  <div className="h-9.5 px-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center text-sm text-slate-700">
                    {lead.assignee?.full_name ?? "Assigned to you"}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-sm">
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-[11px] text-slate-400">Phone</p>
                  <p className="font-medium text-slate-900">{lead.phone}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400">Email</p>
                  <p className="font-medium text-slate-900 truncate">
                    {lead.email || "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-[11px] text-slate-400">Company</p>
                  <p className="font-medium text-slate-900">
                    {lead.company || "—"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
              <div>
                <span className="text-slate-400 block">Created</span>
                <span className="font-medium text-slate-800">
                  {formatDateTimeInTz(lead.created_at, timezone)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Last Contacted</span>
                <span className="font-medium text-slate-800">
                  {formatDateTimeInTz(lead.last_contacted_at, timezone)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Next Follow-up</span>
                <span className="font-medium text-slate-800">
                  {formatDateTimeInTz(lead.next_follow_up_at, timezone)}
                </span>
              </div>
            </div>

            {lead.message ? (
              <div className="pt-3 border-t border-slate-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Original Enquiry
                </h3>
                <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-200/70 whitespace-pre-wrap">
                  {lead.message}
                </p>
              </div>
            ) : null}

            {lead.raw_source_data && Object.keys(lead.raw_source_data).length > 0 ? (
              <div className="pt-3 border-t border-slate-100">
                <SourceSheetFields
                  rawSourceData={lead.raw_source_data}
                  title="Other Details"
                />
              </div>
            ) : null}
          </Card>

          {/* Notes & Messages Timeline (Section 9) */}
          <Card className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Follow-up Notes & Messages
                </h2>
                <p className="text-xs text-slate-500">
                  Chronological CRM log for calls, enquiries, and internal team notes.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                <Info className="w-3.5 h-3.5" />
                Internal CRM logs (not auto-sent)
              </span>
            </div>

            <form onSubmit={handleAddNote} className="space-y-3 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/70">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  value={noteType}
                  onChange={(e) => setNoteType(e.target.value as NoteType)}
                  aria-label="Note type"
                >
                  <option value="internal_note">Internal CRM Note</option>
                  <option value="call_note">Call Log Note</option>
                  <option value="logged_message">
                    Logged Client Interaction (Manual Record)
                  </option>
                </Select>
                <Input
                  value={noteOutcome}
                  onChange={(e) => setNoteOutcome(e.target.value)}
                  placeholder="Optional outcome (e.g. Requested pricing)"
                />
              </div>
              <Textarea
                rows={3}
                required
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Write a detailed follow-up note or call summary..."
              />
              <div className="flex justify-end">
                <Button type="submit" disabled={isPending} size="sm">
                  <MessageSquarePlus className="w-4 h-4" />
                  Save Note
                </Button>
              </div>
            </form>

            <div className="space-y-3">
              {notes.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  No notes recorded yet for this lead.
                </p>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className="p-4 rounded-2xl border border-slate-200/80 bg-white space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-900">
                          {n.author?.full_name ?? "Team Member"}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium text-[11px]">
                          {n.note_type === "call_note"
                            ? "Call Note"
                            : n.note_type === "logged_message"
                            ? "Logged Interaction (Not Auto-Sent)"
                            : "Internal Note"}
                        </span>
                        {n.outcome ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium text-[11px]">
                            Outcome: {n.outcome}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400">
                          {formatDateTimeInTz(n.created_at, timezone)}
                        </span>
                        {role === "admin" || n.created_by === currentUserId ? (
                          <button
                            type="button"
                            onClick={() =>
                              startTransition(async () => {
                                const res = await softDeleteLeadNoteAction(n.id);
                                if (res.success) {
                                  toast.success("Note removed");
                                  router.refresh();
                                } else {
                                  toast.error(res.error ?? "Failed");
                                }
                              })
                            }
                            aria-label="Remove note"
                            className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">
                      {n.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Right Column: Follow-ups & History */}
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                Scheduled Follow-ups
              </h2>
              <Button size="sm" variant="outline" onClick={openNewFollowUp}>
                New
              </Button>
            </div>

            {followUps.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No follow-ups scheduled yet.
              </p>
            ) : (
              <div className="space-y-3">
                {followUps.map((fu) => {
                  const overdue =
                    fu.status === "Pending" &&
                    new Date(fu.follow_up_at).getTime() < Date.now();
                  return (
                    <div
                      key={fu.id}
                      className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                        overdue
                          ? "border-amber-300 bg-amber-50/60"
                          : "border-slate-200 bg-slate-50/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">{fu.title}</p>
                          <p className="text-slate-500 mt-0.5">
                            {fu.follow_up_type} •{" "}
                            {formatDateTimeInTz(fu.follow_up_at, timezone)}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            fu.status === "Completed"
                              ? "bg-emerald-100 text-emerald-700"
                              : fu.status === "Cancelled"
                              ? "bg-slate-200 text-slate-600"
                              : overdue
                              ? "bg-amber-200 text-amber-900"
                              : "bg-indigo-100 text-indigo-700"
                          }`}
                        >
                          {overdue ? "Overdue" : fu.status}
                        </span>
                      </div>

                      {fu.message ? (
                        <p className="text-slate-600">{fu.message}</p>
                      ) : null}
                      {fu.outcome ? (
                        <p className="text-emerald-700 font-medium">
                          Outcome: {fu.outcome}
                        </p>
                      ) : null}

                      {fu.status === "Pending" ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => setCompletingFuId(fu.id)}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Complete
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditFollowUp(fu)}
                          >
                            Reschedule
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleCancelFollowUp(fu.id)}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-600" />
              Status & Activity History
            </h2>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {statusHistory.map((h) => (
                <div
                  key={h.id}
                  className="text-xs border-l-2 border-indigo-200 pl-3 py-0.5"
                >
                  <p className="font-medium text-slate-800">
                    {h.old_status ? `${h.old_status} → ` : "Initial: "}
                    <span className="font-semibold text-indigo-700">
                      {h.new_status}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {h.actor?.full_name ?? "System"} •{" "}
                    {formatDateTimeInTz(h.created_at, timezone)}
                  </p>
                </div>
              ))}

              {activityLogs.map((log) => (
                <div
                  key={log.id}
                  className="text-xs border-l-2 border-slate-200 pl-3 py-0.5"
                >
                  <p className="text-slate-700">{log.summary}</p>
                  <p className="text-[11px] text-slate-400">
                    {log.actor?.full_name ?? "System"} •{" "}
                    {formatDateTimeInTz(log.created_at, timezone)}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Edit Lead Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Lead Details"
      >
        <form onSubmit={handleSaveLeadEdit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Name *
              </label>
              <Input
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone *
              </label>
              <Input
                required
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email
              </label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company
              </label>
              <Input
                value={editForm.company}
                onChange={(e) =>
                  setEditForm({ ...editForm, company: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Campaign
              </label>
              <Input
                value={editForm.campaign}
                onChange={(e) =>
                  setEditForm({ ...editForm, campaign: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Platform
              </label>
              <Input
                value={editForm.platform}
                onChange={(e) =>
                  setEditForm({ ...editForm, platform: e.target.value })
                }
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Summary Notes
            </label>
            <Textarea
              rows={3}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Follow-up Modal */}
      <Modal
        open={fuModalOpen}
        onClose={() => setFuModalOpen(false)}
        title={editingFollowUpId ? "Edit / Reschedule Follow-up" : "Schedule Follow-up"}
      >
        <form onSubmit={handleSaveFollowUp} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Title *
            </label>
            <Input
              required
              value={fuTitle}
              onChange={(e) => setFuTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Type
              </label>
              <Select
                value={fuType}
                onChange={(e) => setFuType(e.target.value as FollowUpType)}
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
                value={fuAt}
                onChange={setFuAt}
                aria-label="Follow-up date and time"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Note / Message
            </label>
            <Textarea
              rows={3}
              value={fuMsg}
              onChange={(e) => setFuMsg(e.target.value)}
              placeholder="Internal CRM follow-up instructions..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setFuModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Save Follow-up"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Complete Follow-up Modal */}
      <Modal
        open={Boolean(completingFuId)}
        onClose={() => setCompletingFuId(null)}
        title="Complete Follow-up"
      >
        <form onSubmit={handleCompleteFollowUp} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Outcome / Result (Optional)
            </label>
            <Textarea
              rows={3}
              value={completionOutcome}
              onChange={(e) => setCompletionOutcome(e.target.value)}
              placeholder="e.g. Client confirmed budget, requested proposal by Friday"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCompletingFuId(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="success" disabled={isPending}>
              Mark Completed
            </Button>
          </div>
        </form>
      </Modal>

      <WonCelebration
        open={wonCelebrationOpen}
        leadName={lead.name}
        returnHref={backHref}
        onClose={() => setWonCelebrationOpen(false)}
      />
    </div>
  );
}
