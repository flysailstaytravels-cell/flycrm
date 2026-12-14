import { isSupabaseConfigured } from "@/lib/supabase/server";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const ready = isSupabaseConfigured();

  return (
    <AuthSplitShell
      headline="Close smarter, not harder."
      subcopy="Sign in to access your Admin command center or Employee sales desk with live Google Sheets sync and calendar follow-ups."
    >
      <LoginForm supabaseReady={ready} />
    </AuthSplitShell>
  );
}
