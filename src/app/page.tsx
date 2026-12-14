import { getAuthContext } from "@/lib/auth/session";
import { HomeLanding } from "@/components/home/HomeLanding";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  const ctx = await getAuthContext();
  const sessionRole =
    ctx && ctx.profile.is_active ? ctx.profile.role : null;

  return <HomeLanding sessionRole={sessionRole} />;
}
