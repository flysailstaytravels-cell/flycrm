import { cache } from "react";
import { unstable_cache } from "next/cache";
import { redirect } from "next/navigation";
import {
  createAdminClient,
  createClient,
  hasSupabaseSecretKey,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { AuthorizationError } from "@/lib/permissions/guards";
import type { Profile, UserRole } from "@/types/database";

export interface AuthContext {
  userId: string;
  profile: Profile;
}

function getCachedProfileById(userId: string) {
  return unstable_cache(
    async (): Promise<Profile | null> => {
      const admin = createAdminClient();
      const { data: profile, error } = await admin
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error || !profile) return null;
      return profile as Profile;
    },
    ["flycrm-profile-by-id", userId],
    { revalidate: 30, tags: [`profile-${userId}`, "profiles"] }
  )();
}

/**
 * Fetches the authenticated user's profile from Supabase.
 * Verifies JWT locally via getClaims() (JWKS) and deduplicates per request via React.cache.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) return null;

  let profile: Profile | null = null;
  if (hasSupabaseSecretKey()) {
    profile = await getCachedProfileById(userId);
  } else {
    const { data, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    if (!profileError && data) {
      profile = data as Profile;
    }
  }

  if (!profile) return null;

  return {
    userId,
    profile,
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
