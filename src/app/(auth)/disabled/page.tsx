import { ShieldBan } from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { Button, Card } from "@/components/ui/primitives";

export default function DisabledAccountPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#f5f5f7]">
      <Card className="w-full max-w-md p-8 text-center border-neutral-200">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
          <ShieldBan className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-black tracking-tight text-neutral-950">
          Account Deactivated
        </h1>
        <p className="text-sm text-neutral-600 mt-2">
          Your CRM access has been disabled by an administrator. If you believe this is
          an error, contact your team admin.
        </p>
        <form action={signOutAction} className="mt-6">
          <Button type="submit" variant="outline" className="w-full">
            Sign out
          </Button>
        </form>
      </Card>
    </div>
  );
}
