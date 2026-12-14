"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LogOut, Save } from "lucide-react";
import { signOutAction, updateMyProfileAction } from "@/actions/auth";
import { Button, Card, Input } from "@/components/ui/primitives";
import type { Profile } from "@/types/database";

export function ProfileEditor({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone ?? "");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateMyProfileAction({ fullName, phone });
      if (!res.success) {
        toast.error(res.error ?? "Failed to update profile");
        return;
      }
      toast.success("Profile updated");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-neutral-950">
          My Profile
        </h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          Manage your display name and contact phone number.
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name
            </label>
            <Input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email (managed by Admin)
            </label>
            <Input value={profile.email} disabled />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone
            </label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Role
            </label>
            <Input value={profile.role} disabled className="capitalize" />
          </div>

          <Button type="submit" disabled={isPending}>
            <Save className="w-4 h-4" />
            {isPending ? "Saving..." : "Save Profile"}
          </Button>
        </form>

        <form
          action={signOutAction}
          className="mt-5 pt-4 border-t border-neutral-100 lg:hidden"
        >
          <Button type="submit" variant="danger" className="w-full">
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </form>
      </Card>
    </div>
  );
}
