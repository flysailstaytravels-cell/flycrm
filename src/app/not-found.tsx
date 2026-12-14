import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#f6f7fb]">
      <Card className="w-full max-w-md p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          404 • Not Found
        </p>
        <h1 className="text-xl font-bold text-slate-900 mt-1">Page not found</h1>
        <p className="text-sm text-slate-600 mt-2">
          The page or lead you requested does not exist or you do not have access to
          view it.
        </p>
        <div className="mt-6">
          <Link href="/">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4" />
              Back to Workspace
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
