import type { Metadata } from "next";
import { Toaster } from "sonner";
import { MotionProvider } from "@/components/providers/MotionProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlyCRM — Lead Management & Follow-up Workspace",
  description:
    "Modern role-based Lead Management CRM powered by Supabase and Google Sheets.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <MotionProvider>
          {children}
          <Toaster richColors position="top-right" closeButton />
        </MotionProvider>
      </body>
    </html>
  );
}
