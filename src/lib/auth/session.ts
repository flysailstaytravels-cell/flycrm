import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { AuthorizationError } from "@/lib/permissions/guards";
import type { Profile, UserRole } from "@/types/database";

export interface AuthContext {
  userId: string;
  profile: Profile;
}

/**
 * Fetches the authenticated user's profile from Supabase.
 * Deduplicated per server request via React.cache so layout + page share one lookup.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) return null;

  return {
    userId: user.id,
    profile: profile as Profile,
  };
});

/**
 * Server Component guard: ensures user is signed in, active, and optionally has a specific role.
 */
export async function requirePageAuth(requiredRole?: UserRole): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  if (!ctx.profile.is_active) {
    redirect("/disabled");
  }
  if (requiredRole && ctx.profile.role !== requiredRole) {
    redirect(ctx.profile.role === "admin" ? "/admin" : "/employee");
  }
  return ctx;
}

/**
 * Server Action / API Route guard: validates session, active status, and role without redirects.
 */
export async function requireActionAuth(requiredRole?: UserRole): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    throw new AuthorizationError("Authentication required", 401);
  }
  if (!ctx.profile.is_active) {
    throw new AuthorizationError("Your account has been deactivated", 403);
  }
  if (requiredRole && ctx.profile.role !== requiredRole) {
    throw new AuthorizationError("Forbidden: insufficient role permissions", 403);
  }
  return ctx;
}
