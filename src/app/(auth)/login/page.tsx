import { isSupabaseConfigured } from "@/lib/supabase/server";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const ready = isSupabaseConfigured();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#f6f7fb] via-white to-indigo-50/60">
      <LoginForm supabaseReady={ready} />
    </div>
  );
}
