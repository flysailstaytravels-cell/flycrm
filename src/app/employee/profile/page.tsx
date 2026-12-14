import { requirePageAuth } from "@/lib/auth/session";
import { ProfileEditor } from "@/components/profile/ProfileEditor";

export default async function EmployeeProfilePage() {
  const ctx = await requirePageAuth("employee");
  return <ProfileEditor profile={ctx.profile} />;
}
