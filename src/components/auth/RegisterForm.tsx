"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import {
  registerAction,
  resendRegistrationOtpAction,
  verifyRegistrationOtpAction,
} from "@/actions/auth";
import { Button, Card, Input } from "@/components/ui/primitives";
import { cn } from "@/lib/utils/cn";
import type { UserRole } from "@/types/database";

export function RegisterForm({ supabaseReady }: { supabaseReady: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [step, setStep] = useState<"details" | "otp">("details");
  const [pendingEmail, setPendingEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const [role, setRole] = useState<UserRole>("employee");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [adminPasskey, setAdminPasskey] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  function handleSubmitDetails(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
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

      setPendingEmail(res.data.email);
      setOtp("");
      setCooldown(60);
      setNotice(`Verification code sent to ${res.data.email}`);
      setStep("otp");
    });
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await verifyRegistrationOtpAction({
        email: pendingEmail,
        otp: otp.replace(/\D/g, ""),
      });

      if (!res.success || !res.data) {
        setError(res.error ?? "OTP verification failed.");
        return;
      }

      router.push(res.data.redirectTo);
      router.refresh();
    });
  }

  function handleResendOtp() {
    if (cooldown > 0 || isPending) return;
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await resendRegistrationOtpAction({ email: pendingEmail });
      if (!res.success) {
        setError(res.error ?? "Could not resend verification code.");
        return;
      }
      setCooldown(60);
      setNotice(`A new verification code was sent to ${pendingEmail}`);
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
            {step === "otp" ? "EMAIL OTP VERIFICATION" : "ACCOUNT REGISTRATION"}
          </span>
          <h1 className="text-2xl font-black tracking-[-0.03em] text-neutral-950 mt-1">
            {step === "otp" ? "Verify Your Email" : "Create FlyCRM Profile"}
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            {step === "otp"
              ? `Enter the verification code sent via Supabase to ${pendingEmail}`
              : "Register as an Employee or Admin"}
          </p>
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

        {notice ? (
          <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        ) : null}

        {error ? (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {step === "otp" ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-xl bg-neutral-50 border border-neutral-200/80 p-3.5 flex items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-neutral-500 block">Registering as</span>
                <span className="font-bold text-neutral-950 capitalize">
                  {role} • {fullName}
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#0c0c0e] text-white font-mono text-[10px] font-bold uppercase">
                Pending OTP
              </span>
            </div>

            <div>
              <label
                htmlFor="otpCode"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5"
              >
                Email Verification Code *
              </label>
              <Input
                id="otpCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={8}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                className="h-13 text-center font-mono text-2xl font-black tracking-[0.45em]"
              />
              <p className="text-[11px] text-neutral-500 mt-1.5">
                Check your inbox or spam folder for the verification code sent to{" "}
                <span className="font-semibold text-neutral-800">{pendingEmail}</span>.
              </p>
            </div>

            <Button
              type="submit"
              disabled={isPending || otp.length < 6}
              className="w-full h-11"
            >
              {isPending ? "Verifying OTP..." : "Verify & Complete Registration"}
              <ArrowRight className="w-4 h-4" />
            </Button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep("details");
                  setError(null);
                  setNotice(null);
                }}
                className="inline-flex items-center gap-1 font-medium text-neutral-500 hover:text-neutral-950 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Edit details
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={cooldown > 0 || isPending}
                className="inline-flex items-center gap-1.5 font-semibold text-[#6b39f4] hover:text-[#5625d6] disabled:text-neutral-400 transition cursor-pointer disabled:cursor-not-allowed"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
            </div>
          </form>
        ) : (
        <form onSubmit={handleSubmitDetails} className="space-y-4">
          {/* Role selector */}
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5">
              Account Profile Type
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole("employee")}
                className={cn(
                  "p-3 rounded-xl border text-left transition cursor-pointer",
                  role === "employee"
                    ? "border-[#0c0c0e] bg-[#0c0c0e] text-white"
                    : "border-neutral-200 bg-white text-neutral-900 hover:bg-neutral-50"
                )}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Users
                    className={cn(
                      "w-4 h-4",
                      role === "employee" ? "text-[#80ff2e]" : "text-neutral-600"
                    )}
                  />
                  Employee
                </div>
                <p
                  className={cn(
                    "text-[11px] mt-1",
                    role === "employee" ? "text-white/70" : "text-neutral-500"
                  )}
                >
                  Assigned leads &amp; calls
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole("admin")}
                className={cn(
                  "p-3 rounded-xl border text-left transition cursor-pointer",
                  role === "admin"
                    ? "border-[#0c0c0e] bg-[#0c0c0e] text-white"
                    : "border-neutral-200 bg-white text-neutral-900 hover:bg-neutral-50"
                )}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <ShieldCheck
                    className={cn(
                      "w-4 h-4",
                      role === "admin" ? "text-[#80ff2e]" : "text-neutral-600"
                    )}
                  />
                  Admin
                </div>
                <p
                  className={cn(
                    "text-[11px] mt-1",
                    role === "admin" ? "text-white/70" : "text-neutral-500"
                  )}
                >
                  Requires Admin Passkey
                </p>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="fullName"
              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5"
            >
              Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5"
              >
                Work Email *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5"
              >
                Phone
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5"
              >
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5"
              >
                Confirm *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="confirmPassword"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat"
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          {role === "admin" ? (
            <div className="rounded-xl bg-[#6b39f4]/6 border border-[#6b39f4]/25 p-3.5 space-y-1.5">
              <label
                htmlFor="adminPasskey"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#6b39f4]"
              >
                Admin Registration Passkey *
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#6b39f4] absolute left-3 top-1/2 -translate-y-1/2" />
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
              <p className="text-[11px] text-neutral-500">
                Passkey is verified strictly on the server.
              </p>
            </div>
          ) : null}

          <Button type="submit" disabled={isPending} className="w-full h-11">
            {isPending
              ? "Sending OTP to email..."
              : `Continue as ${role === "admin" ? "Admin" : "Employee"}`}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>
        )}

        <p className="mt-6 text-center text-xs text-neutral-500">
          Already have a profile?{" "}
          <Link
            href="/login"
            className="font-bold text-neutral-950 hover:text-[#6b39f4] transition"
          >
            Sign in
          </Link>
        </p>
      </Card>
    </motion.div>
  );
}
