"use client";

import React, { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  Building2,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  archiveLeadAction,
  assignLeadsAction,
  bulkUpdateLeadStatusAction,
  changeLeadStatusAction,
  createLeadAction,
  getLeadRawDetailsAction,
  restoreLeadAction,
  syncLeadsFromBackendAction,
} from "@/actions/leads";
import { createFollowUpAction } from "@/actions/follow-ups";
import { formatDateTimeInTz } from "@/lib/utils/format";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { DateRangeFilter } from "@/components/ui/DateRangeFilter";
import { DateTimePicker } from "@/components/ui/DateTimePicker";
import { Modal, SlideDrawer } from "@/components/ui/modal";
import { SourceSheetFields } from "@/components/leads/SourceSheetFields";
import { WonCelebration } from "@/components/leads/WonCelebration";
import type {
  FollowUpType,
  LeadStatusConfig,
  LeadWithAssignee,
  Profile,
  UserRole,
} from "@/types/database";

interface LeadsWorkspaceProps {
  role: UserRole;
  leads: LeadWithAssignee[];
  totalCount: number;
  page: number;
  pageSize: number;
  statuses: LeadStatusConfig[];
  employees: Profile[];
  sources: string[];
  timezone: string;
  celebrateOnWon: boolean;
}

export function LeadsWorkspace({
  role,
  leads,
  totalCount,
  page,
  pageSize,
  statuses,
  employees,
  sources,
  timezone,
  celebrateOnWon,
}: LeadsWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchValue, setSearchValue] = useState(searchParams.get("search") ?? "");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAssignee, setBulkAssignee] = useState<string>("");
  const [bulkStatus, setBulkStatus] = useState<string>("");
  const [createOpen, setCreateOpen] = useState(false);
  const [drawerLead, setDrawerLead] = useState<LeadWithAssignee | null>(null);
  const [rawDetailsByLeadId, setRawDetailsByLeadId] = useState<
    Record<string, Record<string, unknown> | null>
  >({});
  const [loadingRawId, setLoadingRawId] = useState<string | null>(null);
  const [wonLeadName, setWonLeadName] = useState<string | null>(null);

  async function openLeadDrawer(lead: LeadWithAssignee) {
    setDrawerLead(lead);
    if (lead.raw_source_data !== null || lead.id in rawDetailsByLeadId) {
      return;
    }
    setLoadingRawId(lead.id);
    const res = await getLeadRawDetailsAction(lead.id);
    setLoadingRawId((curr) => (curr === lead.id ? null : curr));
    if (res.success) {
      setRawDetailsByLeadId((prev) => ({
        ...prev,
        [lead.id]: res.data ?? null,
      }));
    }
  }
  const [isSyncing, setIsSyncing] = useState(false);

  // Quick follow-up inside drawer
  const [fuTitle, setFuTitle] = useState("Follow-up call");
  const [fuType, setFuType] = useState<FollowUpType>("Call");
  const [fuAt, setFuAt] = useState("");
  const [fuMsg, setFuMsg] = useState("");

  // Create Lead form state
  const [newLead, setNewLead] = useState({
    name: "",
    phone: "",
    email: "",
    company: "",
    source: "Manual",
    campaign: "",
    platform: "",
    message: "",
    status: "New",
    assigned_to: "",
    notes: "",
  });

  const statusColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of statuses) map.set(s.name, s.color);
    return map;
  }, [statuses]);

  const activeStatuses = useMemo(
    () => statuses.filter((s) => s.is_active),
    [statuses]
  );

  // Debounce search URL sync
  useEffect(() => {
    const current = searchParams.get("search") ?? "";
    if (searchValue === current) return;
    const handle = setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString());
      if (searchValue.trim()) next.set("search", searchValue.trim());
      else next.delete("search");
      next.set("page", "1");
      router.push(`${pathname}?${next.toString()}`);
    }, 350);
    return () => clearTimeout(handle);
  }, [searchValue, pathname, router, searchParams]);

  function updateFilterParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    next.set("page", "1");
    router.push(`${pathname}?${next.toString()}`);
  }

  function goToPage(nextPage: number) {
    const next = new URLSearchParams(searchParams.toString());
    next.set("page", String(nextPage));
    router.push(`${pathname}?${next.toString()}`);
  }

  function toggleSelectAll(checked: boolean) {
    setSelectedIds(checked ? leads.map((l) => l.id) : []);
  }

  function toggleSelectRow(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleBulkAssign() {
    if (selectedIds.length === 0) return;
    startTransition(async () => {
      const res = await assignLeadsAction({
        leadIds: selectedIds,
        assignedTo: bulkAssignee === "unassigned" || !bulkAssignee ? null : bulkAssignee,
      });
      if (!res.success) {
        toast.error(res.error ?? "Bulk assignment failed");
        return;
      }
      toast.success(`Updated assignment for ${res.data?.updatedCount ?? 0} lead(s)`);
      setSelectedIds([]);
      router.refresh();
    });
  }

  function handleBulkStatus() {
    if (selectedIds.length === 0 || !bulkStatus) return;
    startTransition(async () => {
      const res = await bulkUpdateLeadStatusAction({
        leadIds: selectedIds,
        newStatus: bulkStatus,
      });
      if (!res.success) {
        toast.error(res.error ?? "Bulk status update failed");
        return;
      }
      toast.success(`Updated status for ${res.data?.updatedCount ?? 0} lead(s)`);
      setSelectedIds([]);
      router.refresh();
    });
  }

  function handleCreateLead(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createLeadAction({
        ...newLead,
        assigned_to: newLead.assigned_to || null,
      });
      if (!res.success) {
        toast.error(res.error ?? "Could not create lead");
        return;
      }
      toast.success("Lead created");
      setCreateOpen(false);
      setNewLead({
        name: "",
        phone: "",
        email: "",
        company: "",
        source: "Manual",
        campaign: "",
        platform: "",
        message: "",
        status: "New",
        assigned_to: "",
        notes: "",
      });
      router.refresh();
    });
  }

  function handleStatusChange(lead: LeadWithAssignee, newStatus: string) {
    startTransition(async () => {
      const res = await changeLeadStatusAction({
        leadId: lead.id,
        newStatus,
      });
      if (!res.success || !res.data) {
        toast.error(res.error ?? "Failed to update status");
        return;
      }
      toast.success(`Status updated to ${newStatus}`);
      if (drawerLead?.id === lead.id) {
        setDrawerLead({ ...drawerLead, status: newStatus });
      }
      if (res.data.celebrateWon && celebrateOnWon) {
        setWonLeadName(lead.name);
      }
      router.refresh();
    });
  }

  function handleQuickAssign(leadId: string, assignedTo: string) {
    startTransition(async () => {
      const res = await assignLeadsAction({
        leadIds: [leadId],
        assignedTo: assignedTo || null,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to assign lead");
        return;
      }
      toast.success("Lead assignment saved");
      router.refresh();
    });
  }

  function handleQuickFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!drawerLead || !fuAt) return;
    startTransition(async () => {
      const res = await createFollowUpAction({
        leadId: drawerLead.id,
        title: fuTitle,
        followUpType: fuType,
        followUpAt: fuAt,
        message: fuMsg,
      });
      if (!res.success) {
        toast.error(res.error ?? "Could not schedule follow-up");
        return;
      }
      toast.success("Follow-up scheduled");
      setFuMsg("");
      setFuAt("");
      router.refresh();
    });
  }

  function handleArchiveToggle(lead: LeadWithAssignee) {
    startTransition(async () => {
      const res = lead.is_archived
        ? await restoreLeadAction(lead.id)
        : await archiveLeadAction(lead.id);
      if (!res.success) {
        toast.error(res.error ?? "Action failed");
        return;
      }
      toast.success(lead.is_archived ? "Lead restored" : "Lead archived");
      setDrawerLead(null);
      router.refresh();
    });
  }

  async function handleSyncLeads() {
    setIsSyncing(true);
    try {
      const res = await syncLeadsFromBackendAction();
      if (!res.success || !res.data) {
        toast.error(res.error ?? "Lead sync failed");
        return;
      }
      toast.success(
        `Sync complete: ${res.data.insertedCount} new, ${res.data.updatedCount} updated, ${res.data.skippedCount} skipped`
      );
      router.refresh();
    } finally {
      setIsSyncing(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const detailBase = role === "admin" ? "/admin/leads" : "/employee/leads";
  const exportQuery = new URLSearchParams();
  if (searchParams.get("status")) exportQuery.set("status", searchParams.get("status")!);
  if (searchParams.get("source")) exportQuery.set("source", searchParams.get("source")!);
  if (searchParams.get("preset")) exportQuery.set("preset", searchParams.get("preset")!);
  if (searchParams.get("from")) exportQuery.set("from", searchParams.get("from")!);
  if (searchParams.get("to")) exportQuery.set("to", searchParams.get("to")!);
  if (role === "admin" && searchParams.get("employee")) {
    exportQuery.set("employee", searchParams.get("employee")!);
  }

  const hasActiveFilters = Boolean(
    searchParams.get("search") ||
      searchParams.get("status") ||
      searchParams.get("source") ||
      searchParams.get("employee") ||
      searchParams.get("preset") ||
      searchParams.get("archived")
  );

  function clearAllFilters() {
    setSearchValue("");
    router.push(pathname);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-neutral-950">
            {role === "admin" ? "All Leads" : "My Assigned Leads"}
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            <span className="font-bold text-neutral-900">{totalCount}</span>{" "}
            {totalCount === 1 ? "lead" : "leads"} matching current filters
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {role === "admin" ? (
            <Button
              variant="outline"
              size="md"
              onClick={handleSyncLeads}
              disabled={isSyncing || isPending}
            >
              <RefreshCw
                className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`}
              />
              {isSyncing ? "Syncing..." : "Sync Leads"}
            </Button>
          ) : null}
          <a href={`/api/leads/export?${exportQuery.toString()}`}>
            <Button variant="outline" size="md">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </a>
          {role === "admin" ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" />
              Add Lead
            </Button>
          ) : null}
        </div>
      </div>

      {/* Filters Bar */}
      <Card className="p-4 space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search name, phone, email, ID..."
              className="pl-9 bg-slate-50/60 focus:bg-white"
            />
          </div>

          <div className="lg:col-span-2">
            <Select
              value={searchParams.get("status") ?? "all"}
              onChange={(e) => updateFilterParam("status", e.target.value)}
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="lg:col-span-2">
            <Select
              value={searchParams.get("source") ?? "all"}
              onChange={(e) => updateFilterParam("source", e.target.value)}
              aria-label="Filter by source"
            >
              <option value="all">All Sources</option>
              {sources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </Select>
          </div>

          {role === "admin" ? (
            <div className="lg:col-span-2">
              <Select
                value={searchParams.get("employee") ?? "all"}
                onChange={(e) => updateFilterParam("employee", e.target.value)}
                aria-label="Filter by employee"
              >
                <option value="all">All Employees</option>
                <option value="unassigned">Unassigned Only</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div className={role === "admin" ? "lg:col-span-2" : "lg:col-span-4"}>
            <Select
              value={searchParams.get("sort") ?? "newest"}
              onChange={(e) => updateFilterParam("sort", e.target.value)}
              aria-label="Sort leads"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="next_follow_up">Next Follow-up</option>
              <option value="status">Status</option>
            </Select>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <DateRangeFilter defaultPreset="today" resetPage />

          <div className="flex flex-wrap items-center gap-3">
            {role === "admin" ? (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={searchParams.get("archived") === "true"}
                  onChange={(e) =>
                    updateFilterParam("archived", e.target.checked ? "true" : "")
                  }
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Show archived
              </label>
            ) : null}
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Reset filters
              </button>
            ) : null}
          </div>
        </div>

        {role === "admin" && selectedIds.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 bg-indigo-50/80 border border-indigo-200 px-3.5 py-2.5 rounded-xl">
            <span className="text-xs font-semibold text-indigo-800 mr-1">
              {selectedIds.length} selected
            </span>
            <div className="w-44">
              <Select
                value={bulkAssignee}
                onChange={(e) => setBulkAssignee(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="">Assign employee...</option>
                <option value="unassigned">Unassign</option>
                {employees
                  .filter((e) => e.is_active)
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name}
                    </option>
                  ))}
              </Select>
            </div>
            <Button
              size="sm"
              onClick={handleBulkAssign}
              disabled={isPending || !bulkAssignee}
            >
              Apply Assign
            </Button>

            <div className="w-40">
              <Select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="">Set status...</option>
                {activeStatuses.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleBulkStatus}
              disabled={isPending || !bulkStatus}
            >
              Apply Status
            </Button>
          </div>
        ) : null}
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        {leads.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title="No leads found"
            description={
              role === "admin"
                ? "Add a lead manually or click Sync Leads to import from Google Sheets."
                : "No leads are currently assigned to your account matching these filters."
            }
            action={
              role === "admin" ? (
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus className="w-4 h-4" />
                  Create First Lead
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-500">
                  {role === "admin" ? (
                    <th className="py-3 pl-4 pr-2 w-9">
                      <input
                        type="checkbox"
                        aria-label="Select all leads"
                        checked={
                          leads.length > 0 && selectedIds.length === leads.length
                        }
                        onChange={(e) => toggleSelectAll(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </th>
                  ) : null}
                  <th className="py-3 px-3">Lead</th>
                  <th className="py-3 px-3">Phone</th>
                  <th className="py-3 px-3">Source / Campaign</th>
                  <th className="py-3 px-3">Status</th>
                  {role === "admin" ? <th className="py-3 px-3">Assigned To</th> : null}
                  <th className="py-3 px-3">Last Contact</th>
                  <th className="py-3 px-3">Next Follow-up</th>
                  <th className="py-3 px-3">Created</th>
                  <th className="py-3 pl-2 pr-4 text-right sticky right-0 bg-slate-50/95 backdrop-blur-xs">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {leads.map((lead) => {
                  const statusColor = statusColorMap.get(lead.status) ?? "#6366f1";
                  const isOverdue =
                    lead.next_follow_up_at &&
                    new Date(lead.next_follow_up_at).getTime() < Date.now();
                  const initials = lead.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr
                      key={lead.id}
                      onClick={() => openLeadDrawer(lead)}
                      className="group hover:bg-neutral-50 transition cursor-pointer"
                    >
                      {role === "admin" ? (
                        <td
                          className="py-3 pl-4 pr-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select ${lead.name}`}
                            checked={selectedIds.includes(lead.id)}
                            onChange={() => toggleSelectRow(lead.id)}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                        </td>
                      ) : null}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[#0c0c0e] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                            {initials || "L"}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate max-w-[165px]">
                              {lead.name}
                              {lead.is_archived ? (
                                <span className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                                  Archived
                                </span>
                              ) : null}
                            </div>
                            {lead.company || lead.email ? (
                              <div className="text-xs text-slate-500 truncate max-w-[165px]">
                                {lead.company || lead.email}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-700 font-medium whitespace-nowrap">
                        {lead.phone}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-medium text-slate-800 whitespace-nowrap">
                            {lead.source}
                          </span>
                          {lead.platform ? (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold uppercase">
                              {lead.platform}
                            </span>
                          ) : null}
                        </div>
                        {lead.campaign ? (
                          <div
                            className="text-[11px] text-slate-500 truncate max-w-[155px]"
                            title={lead.campaign}
                          >
                            {lead.campaign}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={lead.status} color={statusColor} />
                      </td>
                      {role === "admin" ? (
                        <td
                          className="py-3 px-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="w-34">
                            <Select
                              value={lead.assigned_to ?? ""}
                              onChange={(e) =>
                                handleQuickAssign(lead.id, e.target.value)
                              }
                              aria-label={`Assign ${lead.name}`}
                              className="h-8 text-xs"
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
                        </td>
                      ) : null}
                      <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTimeInTz(lead.last_contacted_at, timezone)}
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        {lead.next_follow_up_at ? (
                          <span
                            className={
                              isOverdue
                                ? "text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200"
                                : "text-slate-700"
                            }
                          >
                            {formatDateTimeInTz(lead.next_follow_up_at, timezone)}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTimeInTz(lead.created_at, timezone)}
                      </td>
                      <td
                        className="py-3 pl-2 pr-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-neutral-50 transition"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Link href={`${detailBase}/${lead.id}`}>
                          <Button size="sm" variant="outline">
                            Open
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalCount > pageSize ? (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page {page} of {totalPages} ({totalCount} total)
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      {/* Quick Lead Drawer */}
      <SlideDrawer
        open={Boolean(drawerLead)}
        onClose={() => setDrawerLead(null)}
        title={drawerLead?.name ?? "Lead Details"}
        subtitle={
          drawerLead ? `${drawerLead.source} • ${drawerLead.phone}` : undefined
        }
      >
        {drawerLead ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge
                status={drawerLead.status}
                color={statusColorMap.get(drawerLead.status) ?? "#6366f1"}
              />
              <Link href={`${detailBase}/${drawerLead.id}`}>
                <Button size="sm" variant="primary">
                  Open Full Lead Workspace
                  <ExternalLink className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 rounded-xl p-4 border border-slate-200/70">
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-medium">{drawerLead.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{drawerLead.email || "No email"}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                <span>{drawerLead.company || "No company"}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                <span>{drawerLead.assignee?.full_name || "Unassigned"}</span>
              </div>
            </div>

            {drawerLead.message ? (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Original Enquiry
                </h4>
                <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-200/70">
                  {drawerLead.message}
                </p>
              </div>
            ) : null}

            {loadingRawId === drawerLead.id ? (
              <div className="space-y-2">
                <div className="h-3 w-24 rounded bg-slate-200 animate-pulse" />
                <div className="h-24 w-full rounded-xl bg-slate-100 animate-pulse" />
              </div>
            ) : (
              <SourceSheetFields
                rawSourceData={
                  drawerLead.raw_source_data ??
                  rawDetailsByLeadId[drawerLead.id] ??
                  null
                }
              />
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Quick Status Update
              </label>
              <Select
                value={drawerLead.status}
                disabled={isPending}
                onChange={(e) => handleStatusChange(drawerLead, e.target.value)}
              >
                {activeStatuses.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>

            <form
              onSubmit={handleQuickFollowUp}
              className="space-y-3 pt-4 border-t border-slate-100"
            >
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <CalendarPlus className="w-3.5 h-3.5" />
                Schedule Follow-up
              </h4>
              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  value={fuTitle}
                  onChange={(e) => setFuTitle(e.target.value)}
                  placeholder="Title"
                  required
                />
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
              <DateTimePicker
                value={fuAt}
                onChange={setFuAt}
                required
                aria-label="Follow-up date and time"
              />
              <Textarea
                rows={2}
                value={fuMsg}
                onChange={(e) => setFuMsg(e.target.value)}
                placeholder="Internal CRM follow-up note..."
              />
              <Button type="submit" disabled={isPending} className="w-full">
                Save Follow-up
              </Button>
            </form>

            {role === "admin" ? (
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <Button
                  variant={drawerLead.is_archived ? "outline" : "danger"}
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleArchiveToggle(drawerLead)}
                >
                  {drawerLead.is_archived ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restore Lead
                    </>
                  ) : (
                    <>
                      <Archive className="w-3.5 h-3.5" />
                      Archive Lead
                    </>
                  )}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </SlideDrawer>

      {/* Admin Create Lead Modal */}
      {role === "admin" ? (
        <Modal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          title="Add New Lead"
          description="Create a lead record directly in Supabase."
        >
          <form onSubmit={handleCreateLead} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Name *
                </label>
                <Input
                  required
                  value={newLead.name}
                  onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                  placeholder="Full name"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone *
                </label>
                <Input
                  required
                  value={newLead.phone}
                  onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email
                </label>
                <Input
                  type="email"
                  value={newLead.email}
                  onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                  placeholder="lead@company.com"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company
                </label>
                <Input
                  value={newLead.company}
                  onChange={(e) => setNewLead({ ...newLead, company: e.target.value })}
                  placeholder="Company name"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Source
                </label>
                <Input
                  value={newLead.source}
                  onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Campaign
                </label>
                <Input
                  value={newLead.campaign}
                  onChange={(e) => setNewLead({ ...newLead, campaign: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status
                </label>
                <Select
                  value={newLead.status}
                  onChange={(e) => setNewLead({ ...newLead, status: e.target.value })}
                >
                  {activeStatuses.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assign To
                </label>
                <Select
                  value={newLead.assigned_to}
                  onChange={(e) =>
                    setNewLead({ ...newLead, assigned_to: e.target.value })
                  }
                >
                  <option value="">Unassigned</option>
                  {employees
                    .filter((emp) => emp.is_active)
                    .map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name}
                      </option>
                    ))}
                </Select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Enquiry / Message
              </label>
              <Textarea
                rows={3}
                value={newLead.message}
                onChange={(e) => setNewLead({ ...newLead, message: e.target.value })}
                placeholder="Lead enquiry details..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving..." : "Create Lead"}
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}

      <WonCelebration
        open={Boolean(wonLeadName)}
        leadName={wonLeadName ?? ""}
        returnHref={detailBase}
        onClose={() => setWonLeadName(null)}
      />
    </div>
  );
}
