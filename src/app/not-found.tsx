import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#f5f5f7]">
      <Card className="w-full max-w-md p-8 text-center border-neutral-200">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#6b39f4]">
          404 • NOT FOUND
        </p>
        <h1 className="text-2xl font-black tracking-tight text-neutral-950 mt-1">
          Page not found
        </h1>
        <p className="text-sm text-neutral-600 mt-2">
          The page or lead you requested does not exist or you do not have access to
          view it.
        </p>
        <div className="mt-6">
          <Link href="/">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
