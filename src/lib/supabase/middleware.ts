import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = new Set([
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/auth/callback",
  "/disabled",
]);

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const pathname = request.nextUrl.pathname;

  // Allow healthcheck and cron endpoint (which verifies CRON_SECRET itself)
  if (pathname.startsWith("/api/health") || pathname.startsWith("/api/cron/")) {
    return supabaseResponse;
  }

  // If Supabase env is not yet configured, allow /, /login, and /register
  if (
    !url ||
    !publishableKey ||
    url.includes("your-project-ref") ||
    publishableKey.includes("your-publishable-key")
  ) {
    if (pathname !== "/" && pathname !== "/login" && pathname !== "/register") {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      return NextResponse.redirect(redirectUrl);
    }
    return supabaseResponse;
  }

  const isPublic = PUBLIC_PATHS.has(pathname);

  // Fast-path public routes when user has no Supabase session cookies
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-"));
  if (isPublic && !hasAuthCookie) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Verify JWT locally against cached JWKS (with automatic token refresh when expired)
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  const userId = claimsError ? null : claimsData?.claims?.sub ?? null;

  if (!userId) {
    if (isPublic) return supabaseResponse;
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Role & active checks are authoritatively enforced in AdminLayout / EmployeeLayout
  // via React-cached requirePageAuth(), avoiding a duplicate profiles DB roundtrip on every prefetch.
  return supabaseResponse;
}
