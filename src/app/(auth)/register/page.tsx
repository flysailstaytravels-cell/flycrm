import { isSupabaseConfigured } from "@/lib/supabase/server";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const dynamic = "force-dynamic";

export default function RegisterPage() {
  const ready = isSupabaseConfigured();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#f6f7fb] via-white to-indigo-50/60">
      <RegisterForm supabaseReady={ready} />
    </div>
  );
}
