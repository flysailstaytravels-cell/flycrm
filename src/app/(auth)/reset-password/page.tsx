"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { resetPasswordAction } from "@/actions/auth";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { Button, Card, Input } from "@/components/ui/primitives";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await resetPasswordAction(formData);
      if (!res.success) {
        setError(res.error ?? "Failed to update password.");
        return;
      }
      router.push("/login");
    });
  }

  return (
    <AuthSplitShell
      headline="Secure your workspace."
      subcopy="Choose a strong password of at least 8 characters to finish recovering your FlyCRM account."
    >
      <Card className="w-full max-w-md p-8 border-neutral-200 shadow-sm">
        <h1 className="text-2xl font-black tracking-[-0.03em] text-neutral-950">
          Choose a new password
        </h1>
        <p className="text-xs text-neutral-500 mt-1 mb-6">
          Use at least 8 characters for strong account security.
        </p>

        {error ? (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
            {error}
          </div>
        ) : null}

        <form action={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="password"
              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5"
            >
              New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={8}
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                minLength={8}
                className="pl-9"
              />
            </div>
          </div>

          <Button type="submit" disabled={isPending} className="w-full h-11">
            {isPending ? "Updating..." : "Update password"}
          </Button>
        </form>
      </Card>
    </AuthSplitShell>
  );
}
