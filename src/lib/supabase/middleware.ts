import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = new Set([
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

  // If Supabase env is not yet configured, allow /login to render a clear setup guide
  if (
    !url ||
    !publishableKey ||
    url.includes("your-project-ref") ||
    publishableKey.includes("your-publishable-key")
  ) {
    if (pathname !== "/login" && pathname !== "/register") {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      return NextResponse.redirect(redirectUrl);
    }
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isPublic = PUBLIC_PATHS.has(pathname);

  if (!user) {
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

  // Load user's profile role & active state directly on the server
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.is_active) {
    if (pathname === "/disabled") return supabaseResponse;
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Account is disabled" }, { status: 403 });
    }
    const disabledUrl = request.nextUrl.clone();
    disabledUrl.pathname = "/disabled";
    return NextResponse.redirect(disabledUrl);
  }

  const homePath = profile.role === "admin" ? "/admin" : "/employee";

  // Redirect authenticated active users away from login, register, or root to their dashboard
  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/disabled"
  ) {
    const destUrl = request.nextUrl.clone();
    destUrl.pathname = homePath;
    return NextResponse.redirect(destUrl);
  }

  // Strictly block employees from /admin routes and admins from accidental role confusion
  if (pathname.startsWith("/admin") && profile.role !== "admin") {
    const forbiddenUrl = request.nextUrl.clone();
    forbiddenUrl.pathname = "/employee";
    return NextResponse.redirect(forbiddenUrl);
  }

  if (pathname.startsWith("/employee") && profile.role !== "employee") {
    const adminUrl = request.nextUrl.clone();
    adminUrl.pathname = "/admin";
    return NextResponse.redirect(adminUrl);
  }

  return supabaseResponse;
}
