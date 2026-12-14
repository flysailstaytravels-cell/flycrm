"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ExternalLink, ShieldCheck, UserPlus } from "lucide-react";
import {
  createEmployeeAction,
  toggleEmployeeActiveAction,
} from "@/actions/employees";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import type { EmployeePerformanceRow } from "@/lib/reports/metrics";
import type { Profile } from "@/types/database";

export function EmployeesManager({
  profiles,
  performanceRows,
  currentAdminId,
}: {
  profiles: Profile[];
  performanceRows: EmployeePerformanceRow[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    role: "employee" as "employee" | "admin",
  });

  const perfMap = new Map(performanceRows.map((r) => [r.employeeId, r]));

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createEmployeeAction(form);
      if (!res.success) {
        toast.error(res.error ?? "Could not create user");
        return;
      }
      toast.success(`Account created for ${form.fullName}`);
      setOpen(false);
      setForm({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        role: "employee",
      });
      router.refresh();
    });
  }

  function handleToggleActive(emp: Profile) {
    startTransition(async () => {
      const res = await toggleEmployeeActiveAction(emp.id, !emp.is_active);
      if (!res.success) {
        toast.error(res.error ?? "Failed to update account");
        return;
      }
      toast.success(
        emp.is_active ? `${emp.full_name} deactivated` : `${emp.full_name} reactivated`
      );
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-neutral-950">
            Team &amp; Employees
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Manage employee access, active status, and lead conversion performance.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <UserPlus className="w-4 h-4" />
          Add Employee
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-500">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Assigned Leads</th>
                <th className="py-3 px-4">Won Leads</th>
                <th className="py-3 px-4">Conversion</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profiles.map((emp) => {
                const perf = perfMap.get(emp.id);
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{emp.full_name}</p>
                      <p className="text-xs text-slate-500">{emp.email}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          emp.role === "admin"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {emp.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          emp.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {emp.is_active ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">{perf?.totalAssigned ?? 0}</td>
                    <td className="py-3.5 px-4 font-semibold text-emerald-700">
                      {perf?.wonLeads ?? 0}
                    </td>
                    <td className="py-3.5 px-4">{perf?.conversionRate ?? 0}%</td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <Link href={`/admin/employees/${emp.id}`}>
                        <Button size="sm" variant="outline">
                          Details
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                      {emp.id !== currentAdminId ? (
                        <Button
                          size="sm"
                          variant={emp.is_active ? "danger" : "success"}
                          disabled={isPending}
                          onClick={() => handleToggleActive(emp)}
                        >
                          {emp.is_active ? "Deactivate" : "Reactivate"}
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Team Member"
        description="Creates a Supabase Auth user and CRM profile via server-side admin API."
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <Input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Work Email *
            </label>
            <Input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone
              </label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Role
              </label>
              <Select
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value as "employee" | "admin" })
                }
              >
                <option value="employee">Employee</option>
                <option value="admin">Admin</option>
              </Select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Temporary Password *
            </label>
            <Input
              required
              type="password"
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 8 characters"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Creating..." : "Create Account"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
