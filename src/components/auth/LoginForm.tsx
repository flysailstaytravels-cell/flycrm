"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, Lock, Mail } from "lucide-react";
import { signInAction } from "@/actions/auth";
import { Button, Card, Input } from "@/components/ui/primitives";

export function LoginForm({ supabaseReady }: { supabaseReady: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await signInAction(formData);
      if (!res.success || !res.data) {
        setError(res.error ?? "Unable to sign in.");
        return;
      }
      router.push(res.data.redirectTo);
      router.refresh();
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="w-full max-w-md"
    >
      <Card className="p-8 border-neutral-200 shadow-sm">
        <div className="mb-6">
          <span className="font-mono text-[10px] font-bold tracking-[0.16em] uppercase text-[#6b39f4]">
            PORTAL SIGN IN
          </span>
          <h1 className="text-2xl font-black tracking-[-0.03em] text-neutral-950 mt-1">
            Sign in to FlyCRM
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Admin &amp; Employee Lead Management Portal
          </p>
        </div>

        {!supabaseReady ? (
          <div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 space-y-1">
            <p className="font-semibold">Supabase Project URL not set yet</p>
            <p>
              Replace <code>https://your-project-ref.supabase.co</code> in{" "}
              <code>.env.local</code> with your real Supabase Project URL and restart{" "}
              <code>npm run dev</code>.
            </p>
          </div>
        ) : null}

        {error ? (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        <form action={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5"
            >
              Work Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@company.com"
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="password"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#6b39f4] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="pl-9"
              />
            </div>
          </div>

          <Button type="submit" disabled={isPending} className="w-full h-11">
            {isPending ? "Signing in..." : "Sign in"}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-neutral-500">
          Need a new profile?{" "}
          <Link
            href="/register"
            className="font-bold text-neutral-950 hover:text-[#6b39f4] transition"
          >
            Register Admin or Employee
          </Link>
        </p>
      </Card>
    </motion.div>
  );
}
