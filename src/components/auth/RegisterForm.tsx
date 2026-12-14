"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { registerAction } from "@/actions/auth";
import { Button, Card, Input } from "@/components/ui/primitives";
import { cn } from "@/lib/utils/cn";
import type { UserRole } from "@/types/database";

export function RegisterForm({ supabaseReady }: { supabaseReady: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [role, setRole] = useState<UserRole>("employee");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [adminPasskey, setAdminPasskey] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await registerAction({
        fullName,
        email,
        phone,
        password,
        confirmPassword,
        role,
        adminPasskey: role === "admin" ? adminPasskey : "",
      });

      if (!res.success || !res.data) {
        setError(res.error ?? "Registration failed.");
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
      <Card className="p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 text-white flex items-center justify-center shadow-sm">
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 2L11 13" />
              <path d="M22 2L15 22l-4-9-9-4 20-7z" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Create FlyCRM Profile</h1>
            <p className="text-xs text-slate-500">
              Register as an Employee or Admin
            </p>
          </div>
        </div>

        {!supabaseReady ? (
          <div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 space-y-1">
            <p className="font-semibold">Supabase URL not configured yet</p>
            <p>
              Set your actual <code>NEXT_PUBLIC_SUPABASE_URL</code> in{" "}
              <code>.env.local</code> and restart the dev server before registering.
            </p>
          </div>
        ) : null}

        {error ? (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Account Profile Type
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole("employee")}
                className={cn(
                  "p-3 rounded-xl border text-left transition cursor-pointer",
                  role === "employee"
                    ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                    : "border-slate-200 hover:bg-slate-50"
                )}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <Users className="w-4 h-4 text-indigo-600" />
                  Employee
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Assigned leads &amp; follow-ups
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole("admin")}
                className={cn(
                  "p-3 rounded-xl border text-left transition cursor-pointer",
                  role === "admin"
                    ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                    : "border-slate-200 hover:bg-slate-50"
                )}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  Admin
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Requires Admin Passkey
                </p>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="fullName"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="fullName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
                className="pl-9"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Work Email *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="pl-9"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="phone"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Phone (Optional)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars"
                  className="pl-9"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="confirmPassword"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          {role === "admin" ? (
            <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3.5 space-y-1.5">
              <label
                htmlFor="adminPasskey"
                className="block text-xs font-semibold text-indigo-900"
              >
                Admin Registration Passkey *
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="adminPasskey"
                  type="password"
                  required
                  value={adminPasskey}
                  onChange={(e) => setAdminPasskey(e.target.value)}
                  placeholder="Enter admin passkey"
                  className="pl-9 bg-white"
                />
              </div>
              <p className="text-[11px] text-indigo-700">
                Passkey is verified strictly on the server.
              </p>
            </div>
          ) : null}

          <Button type="submit" disabled={isPending} className="w-full h-10">
            {isPending ? "Creating profile..." : `Register as ${role === "admin" ? "Admin" : "Employee"}`}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Already have a profile?{" "}
          <Link
            href="/login"
            className="font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Sign in
          </Link>
        </p>
      </Card>
    </motion.div>
  );
}
