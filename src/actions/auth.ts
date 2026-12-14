"use server";

import { revalidatePath } from "next/cache";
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
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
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
    return {
      success: false,
      error: "Invalid email or password.",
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
): Promise<ActionResult<{ redirectTo: string }>> {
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
  const rate = checkRateLimit(`register:${input.email.toLowerCase()}`, 8, 60_000);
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

  const supabaseAdmin = createAdminClient();
  const { data: createdAuth, error: createErr } =
    await supabaseAdmin.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName },
    });

  if (createErr || !createdAuth.user) {
    return {
      success: false,
      error: createErr?.message ?? "Could not create user account.",
    };
  }

  const { error: profileErr } = await supabaseAdmin.from("profiles").upsert(
    {
      id: createdAuth.user.id,
      full_name: input.fullName,
      email: input.email,
      phone: input.phone ?? null,
      role: input.role,
      is_active: true,
    },
    { onConflict: "id" }
  );

  if (profileErr) {
    // Roll back the auth user so the user is not left half-created on retry
    await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id).catch(() => {});
    const isPermissionError = profileErr.code === "42501";
    return {
      success: false,
      error: isPermissionError
        ? "Database permission denied on public.profiles. Check table permissions for service_role in Supabase SQL Editor and retry."
        : `Profile initialization failed: ${profileErr.message}`,
    };
  }

  await recordActivity({
    supabase: supabaseAdmin,
    actorUserId: createdAuth.user.id,
    actionType: "auth_registered",
    entityType: "profile",
    entityId: createdAuth.user.id,
    summary: `Registered ${input.role} account for '${input.fullName}'`,
    newValues: { role: input.role },
  });

  // Sign in immediately to set session cookies
  const supabase = await createClient();
  const { error: signInErr } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (signInErr) {
    return {
      success: true,
      data: { redirectTo: "/login" },
    };
  }

  return {
    success: true,
    data: {
      redirectTo: input.role === "admin" ? "/admin" : "/employee",
    },
  };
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
