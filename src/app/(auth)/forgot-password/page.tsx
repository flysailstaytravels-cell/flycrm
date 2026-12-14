"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { forgotPasswordAction } from "@/actions/auth";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { Button, Card, Input } from "@/components/ui/primitives";

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await forgotPasswordAction(formData);
      if (!res.success) {
        setError(res.error ?? "Failed to send reset email.");
        return;
      }
      setSent(true);
    });
  }

  return (
    <AuthSplitShell
      headline="Reset access in seconds."
      subcopy="Enter your work email and we will send a secure one-time recovery link straight to your inbox."
    >
      <Card className="w-full max-w-md p-8 border-neutral-200 shadow-sm">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider font-semibold text-neutral-500 hover:text-black mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to login
        </Link>

        <h1 className="text-2xl font-black tracking-[-0.03em] text-neutral-950">
          Reset your password
        </h1>
        <p className="text-xs text-neutral-500 mt-1 mb-6">
          Enter your work email and we will send a secure password recovery link.
        </p>

        {sent ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-sm text-emerald-800">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold">Check your inbox</p>
              <p className="text-xs mt-1">
                If an account matches that email, a password reset link has been sent.
              </p>
            </div>
          </div>
        ) : (
          <form action={handleSubmit} className="space-y-4">
            {error ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                {error}
              </div>
            ) : null}
            <div>
              <label
                htmlFor="email"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="you@company.com"
                  className="pl-9"
                />
              </div>
            </div>
            <Button type="submit" disabled={isPending} className="w-full h-11">
              {isPending ? "Sending link..." : "Send reset link"}
            </Button>
          </form>
        )}
      </Card>
    </AuthSplitShell>
  );
}
