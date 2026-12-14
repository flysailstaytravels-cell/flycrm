"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Save } from "lucide-react";
import {
  saveAppSettingsAction,
  saveLeadStatusConfigAction,
} from "@/actions/settings";
import { Button, Card, Input, Select, StatusBadge } from "@/components/ui/primitives";
import type {
  AppSettings,
  FollowUpType,
  LeadStatusConfig,
} from "@/types/database";

const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Singapore",
  "Australia/Sydney",
];

export function SettingsManager({
  settings,
  statuses,
}: {
  settings: AppSettings;
  statuses: LeadStatusConfig[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [businessName, setBusinessName] = useState(settings.business_name);
  const [timezone, setTimezone] = useState(settings.business_timezone);
  const [defaultFollowUpType, setDefaultFollowUpType] = useState<FollowUpType>(
    settings.follow_up_defaults?.defaultType ?? "Call"
  );
  const [celebrateOnWon, setCelebrateOnWon] = useState(
    settings.ui_preferences?.celebrateOnWon ?? true
  );

  const [newStatus, setNewStatus] = useState({
    name: "",
    color: "#6366f1",
    sortOrder: (statuses.length + 1) * 10,
    isWon: false,
    isLost: false,
  });

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveAppSettingsAction({
        businessName,
        businessTimezone: timezone,
        defaultFollowUpType,
        celebrateOnWon,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to save settings");
        return;
      }
      toast.success("CRM settings updated");
      router.refresh();
    });
  }

  function handleToggleStatusActive(s: LeadStatusConfig) {
    startTransition(async () => {
      const res = await saveLeadStatusConfigAction({
        id: s.id,
        name: s.name,
        color: s.color,
        sortOrder: s.sort_order,
        isWon: s.is_won,
        isLost: s.is_lost,
        isActive: !s.is_active,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to update status");
        return;
      }
      toast.success(`Updated '${s.name}'`);
      router.refresh();
    });
  }

  function handleAddStatus(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveLeadStatusConfigAction({
        ...newStatus,
        isActive: true,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to add status");
        return;
      }
      toast.success(`Added status '${newStatus.name}'`);
      setNewStatus({
        name: "",
        color: "#6366f1",
        sortOrder: (statuses.length + 2) * 10,
        isWon: false,
        isLost: false,
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-neutral-950">
          CRM Settings
        </h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          Configure workspace timezone, follow-up defaults, and lead pipeline statuses.
        </p>
      </div>

      {/* General Workspace Settings */}
      <Card className="p-6">
        <form onSubmit={handleSaveSettings} className="space-y-4 max-w-2xl">
          <h2 className="text-base font-semibold text-slate-900">
            Workspace Preferences
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Business / Workspace Name
              </label>
              <Input
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Business Timezone
              </label>
              <Select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              >
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Follow-up Type
              </label>
              <Select
                value={defaultFollowUpType}
                onChange={(e) =>
                  setDefaultFollowUpType(e.target.value as FollowUpType)
                }
              >
                <option value="Call">Call</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Email">Email</option>
                <option value="Meeting">Meeting</option>
                <option value="Other">Other</option>
              </Select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={celebrateOnWon}
              onChange={(e) => setCelebrateOnWon(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Show celebratory confetti animation when a lead transitions to Won
          </label>

          <div>
            <Button type="submit" disabled={isPending}>
              <Save className="w-4 h-4" />
              Save Settings
            </Button>
          </div>
        </form>
      </Card>

      {/* Configurable Lead Statuses */}
      <Card className="p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Configurable Lead Statuses
          </h2>
          <p className="text-xs text-slate-500">
            Server-validated list of statuses available across lead workflows.
          </p>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {statuses.map((s) => (
            <div
              key={s.id}
              className="px-4 py-3 flex items-center justify-between gap-4 bg-white"
            >
              <div className="flex items-center gap-3">
                <StatusBadge status={s.name} color={s.color} />
                {s.is_won ? (
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    Won State
                  </span>
                ) : null}
                {s.is_lost ? (
                  <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                    Lost State
                  </span>
                ) : null}
              </div>
              <Button
                size="sm"
                variant={s.is_active ? "outline" : "success"}
                disabled={isPending}
                onClick={() => handleToggleStatusActive(s)}
              >
                {s.is_active ? "Disable" : "Enable"}
              </Button>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddStatus}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-100 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              New Status Label
            </label>
            <Input
              required
              value={newStatus.name}
              onChange={(e) => setNewStatus({ ...newStatus, name: e.target.value })}
              placeholder="e.g. Proposal Sent"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Badge Color
            </label>
            <Input
              type="color"
              value={newStatus.color}
              onChange={(e) =>
                setNewStatus({ ...newStatus, color: e.target.value })
              }
              className="p-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sort Order
            </label>
            <Input
              type="number"
              value={newStatus.sortOrder}
              onChange={(e) =>
                setNewStatus({ ...newStatus, sortOrder: Number(e.target.value) })
              }
            />
          </div>
          <Button type="submit" disabled={isPending}>
            <Plus className="w-4 h-4" />
            Add Status
          </Button>
        </form>
      </Card>
    </div>
  );
}
