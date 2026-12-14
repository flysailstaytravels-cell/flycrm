"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { forgotPasswordAction } from "@/actions/auth";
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
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#f6f7fb]">
      <Card className="w-full max-w-md p-8">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to login
        </Link>

        <h1 className="text-xl font-bold text-slate-900">Reset your password</h1>
        <p className="text-xs text-slate-500 mt-1 mb-6">
          Enter your work email and we will send a secure password recovery link.
        </p>

        {sent ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-sm text-emerald-800">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-semibold">Check your inbox</p>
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
              <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Sending link..." : "Send reset link"}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
