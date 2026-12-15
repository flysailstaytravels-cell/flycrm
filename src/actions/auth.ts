"use server";

import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  createAdminClient,
  createClient,
  hasSupabaseSecretKey,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { requireActionAuth } from "@/lib/auth/session";
import { verifyAdminPasskey } from "@/lib/auth/passkey";
import {
  PENDING_REG_COOKIE,
  signPendingRegistration,
  verifyPendingRegistration,
} from "@/lib/auth/pending-registration";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendRegistrationOtpSchema,
  resetPasswordSchema,
  verifyRegistrationOtpSchema,
} from "@/lib/validations/schemas";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { recordActivity } from "@/lib/activity/logger";
import type { ActionResult } from "@/types/database";

export async function signInAction(
  formData: FormData
): Promise<ActionResult<{ redirectTo: string }>> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error:
        "Set your real NEXT_PUBLIC_SUPABASE_URL in .env.local (replacing https://your-project-ref.supabase.co) and restart npm run dev.",
    };
  }

  const rawEmail = String(formData.get("email") ?? "");
  const rate = checkRateLimit(`login:${rawEmail.toLowerCase()}`, 10, 60_000);
  if (!rate.allowed) {
    return {
      success: false,
      error: `Too many login attempts. Please retry in ${rate.retryAfterSeconds}s.`,
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid login credentials.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    const isUnconfirmed =
      error?.code === "email_not_confirmed" ||
      error?.message?.toLowerCase().includes("email not confirmed");
    return {
      success: false,
      error: isUnconfirmed
        ? "Email not verified yet. Complete OTP verification on /register before logging in."
        : "Invalid email or password.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active, full_name")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile) {
    await supabase.auth.signOut();
    return {
      success: false,
      error: "User profile not found. Contact your administrator.",
    };
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return {
      success: false,
      error: "Your account is currently deactivated. Contact your administrator.",
    };
  }

  await recordActivity({
    supabase,
    actorUserId: data.user.id,
    actionType: "auth_login",
    entityType: "profile",
    entityId: data.user.id,
    summary: `${profile.full_name} signed in`,
  });

  return {
    success: true,
    data: {
      redirectTo: profile.role === "admin" ? "/admin" : "/employee",
    },
  };
}

export async function registerAction(
  rawInput: unknown
): Promise<ActionResult<{ email: string; requiresOtp: boolean }>> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error:
        "Supabase URL and Publishable key must be configured in .env.local first.",
    };
  }

  if (!hasSupabaseSecretKey()) {
    return {
      success: false,
      error: "SUPABASE_SECRET_KEY is required on the server for registration.",
    };
  }

  const parsed = registerSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid registration details.",
    };
  }

  const input = parsed.data;
  const emailLower = input.email.toLowerCase();
  const rate = checkRateLimit(`register:${emailLower}`, 8, 60_000);
  if (!rate.allowed) {
    return {
      success: false,
      error: `Too many registration attempts. Retry in ${rate.retryAfterSeconds}s.`,
    };
  }

  if (input.role === "admin") {
    const configuredPasskey = process.env.ADMIN_REGISTRATION_PASSKEY;
    if (!configuredPasskey) {
      return {
        success: false,
        error: "Admin registration passkey is not configured on the server.",
      };
    }
    if (!verifyAdminPasskey(input.adminPasskey, configuredPasskey)) {
      return {
        success: false,
        error: "Invalid Admin passkey.",
      };
    }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const supabase = await createClient();
  const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
    email: emailLower,
    password: input.password,
    options: {
      data: { full_name: input.fullName },
      emailRedirectTo: `${appUrl}/auth/callback?next=/login`,
    },
  });

  if (signUpErr || !signUpData.user) {
    return {
      success: false,
      error: signUpErr?.message ?? "Could not start registration.",
    };
  }

  // Supabase returns an empty identities array when an already-confirmed user signs up again.
  if (
    signUpData.user.email_confirmed_at ||
    (Array.isArray(signUpData.user.identities) &&
      signUpData.user.identities.length === 0)
  ) {
    return {
      success: false,
      error: "An account with this email is already registered. Please log in.",
    };
  }

  // Keep profile inactive until email OTP verification succeeds.
  const supabaseAdmin = createAdminClient();
  const { error: prepErr } = await supabaseAdmin.from("profiles").upsert(
    {
      id: signUpData.user.id,
      full_name: input.fullName,
      email: emailLower,
      phone: input.phone ?? null,
      role: "employee",
      is_active: false,
    },
    { onConflict: "id" }
  );

  if (prepErr) {
    await supabaseAdmin.auth.admin
      .deleteUser(signUpData.user.id)
      .catch(() => {});
    const isPermissionError = prepErr.code === "42501";
    return {
      success: false,
      error: isPermissionError
        ? "Database permission denied on public.profiles. Check table permissions for service_role in Supabase SQL Editor and retry."
        : `Profile preparation failed: ${prepErr.message}`,
    };
  }

  const signedPending = signPendingRegistration({
    userId: signUpData.user.id,
    email: emailLower,
    fullName: input.fullName,
    phone: input.phone ?? null,
    role: input.role,
  });

  if (!signedPending) {
    return {
      success: false,
      error: "Server signing configuration is missing.",
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(PENDING_REG_COOKIE, signedPending, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 60,
  });

  return {
    success: true,
    data: {
      email: emailLower,
      requiresOtp: true,
    },
  };
}

export async function verifyRegistrationOtpAction(
  rawInput: unknown
): Promise<ActionResult<{ redirectTo: string }>> {
  if (!isSupabaseConfigured() || !hasSupabaseSecretKey()) {
    return {
      success: false,
      error: "Supabase configuration is incomplete on the server.",
    };
  }

  const parsed = verifyRegistrationOtpSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid OTP code.",
    };
  }

  const emailLower = parsed.data.email.toLowerCase();
  const rate = checkRateLimit(`verify-otp:${emailLower}`, 10, 60_000);
  if (!rate.allowed) {
    return {
      success: false,
      error: `Too many OTP attempts. Please retry in ${rate.retryAfterSeconds}s.`,
    };
  }

  const cookieStore = await cookies();
  const pending = verifyPendingRegistration(
    cookieStore.get(PENDING_REG_COOKIE)?.value
  );

  if (!pending || pending.email.toLowerCase() !== emailLower) {
    return {
      success: false,
      error: "Registration session expired. Please submit the registration form again.",
    };
  }

  const supabase = await createClient();
  const { data: verifyData, error: verifyErr } = await supabase.auth.verifyOtp({
    email: emailLower,
    token: parsed.data.otp,
    type: "signup",
  });

  if (verifyErr || !verifyData.user) {
    return {
      success: false,
      error:
        verifyErr?.message ??
        "Invalid or expired OTP code. Please check your email or request a new code.",
    };
  }

  if (verifyData.user.id !== pending.userId) {
    return {
      success: false,
      error: "Verification mismatch. Please register again.",
    };
  }

  const supabaseAdmin = createAdminClient();
  const { error: profileErr } = await supabaseAdmin.from("profiles").upsert(
    {
      id: verifyData.user.id,
      full_name: pending.fullName,
      email: emailLower,
      phone: pending.phone ?? null,
      role: pending.role,
      is_active: true,
    },
    { onConflict: "id" }
  );

  if (profileErr) {
    return {
      success: false,
      error: `Could not activate profile: ${profileErr.message}`,
    };
  }

  cookieStore.delete(PENDING_REG_COOKIE);
  revalidateTag(`profile-${verifyData.user.id}`);
  revalidateTag("profiles");

  await recordActivity({
    supabase: supabaseAdmin,
    actorUserId: verifyData.user.id,
    actionType: "auth_registered",
    entityType: "profile",
    entityId: verifyData.user.id,
    summary: `Verified & registered ${pending.role} account for '${pending.fullName}'`,
    newValues: { role: pending.role },
  });

  return {
    success: true,
    data: {
      redirectTo: pending.role === "admin" ? "/admin" : "/employee",
    },
  };
}

export async function resendRegistrationOtpAction(
  rawInput: unknown
): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Supabase is not configured." };
  }

  const parsed = resendRegistrationOtpSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const emailLower = parsed.data.email.toLowerCase();
  const rate = checkRateLimit(`resend-otp:${emailLower}`, 3, 60_000);
  if (!rate.allowed) {
    return {
      success: false,
      error: `Please wait ${rate.retryAfterSeconds}s before requesting another code.`,
    };
  }

  const cookieStore = await cookies();
  const pending = verifyPendingRegistration(
    cookieStore.get(PENDING_REG_COOKIE)?.value
  );
  if (!pending || pending.email.toLowerCase() !== emailLower) {
    return {
      success: false,
      error: "Registration session expired. Please submit the form again.",
    };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: emailLower,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/login`,
    },
  });

  if (error) {
    return {
      success: false,
      error: error.message || "Could not resend OTP right now.",
    };
  }

  return { success: true, data: null };
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await recordActivity({
        supabase,
        actorUserId: user.id,
        actionType: "auth_logout",
        entityType: "profile",
        entityId: user.id,
        summary: "User signed out",
      });
    }
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function forgotPasswordAction(
  formData: FormData
): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Supabase is not configured." };
  }

  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return { success: false, error: "Could not send password reset email." };
  }

  return { success: true, data: null };
}

export async function resetPasswordAction(
  formData: FormData
): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Supabase is not configured." };
  }

  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid password.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      success: false,
      error: "Your reset session has expired. Request a new password reset link.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { success: false, error: "Failed to update password." };
  }

  return { success: true, data: null };
}

export async function updateMyProfileAction(input: {
  fullName: string;
  phone?: string | null;
}): Promise<ActionResult<null>> {
  try {
    const ctx = await requireActionAuth();
    const fullName = input.fullName.trim();
    if (fullName.length < 2) {
      return { success: false, error: "Full name must be at least 2 characters." };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        phone: input.phone?.trim() || null,
      })
      .eq("id", ctx.userId);

    if (error) {
      return { success: false, error: "Could not update profile." };
    }

    await recordActivity({
      supabase,
      actorUserId: ctx.userId,
      actionType: "profile_updated",
      entityType: "profile",
      entityId: ctx.userId,
      summary: "Updated personal profile details",
    });

    revalidateTag(`profile-${ctx.userId}`);
    revalidateTag("profiles");
    revalidatePath("/employee/profile");
    revalidatePath("/admin");
    return { success: true, data: null };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unauthorized",
    };
  }
}
