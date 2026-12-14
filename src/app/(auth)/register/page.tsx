import { isSupabaseConfigured } from "@/lib/supabase/server";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const dynamic = "force-dynamic";

export default function RegisterPage() {
  const ready = isSupabaseConfigured();

  return (
    <AuthSplitShell
      headline="Join your team's sales workspace."
      subcopy="Create an Employee profile to manage assigned leads, or register as an Admin with your team passkey — verified via Supabase email OTP."
    >
      <RegisterForm supabaseReady={ready} />
    </AuthSplitShell>
  );
}
