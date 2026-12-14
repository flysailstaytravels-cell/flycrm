import type { Metadata } from "next";
import { Toaster } from "sonner";
import { MotionProvider } from "@/components/providers/MotionProvider";
import "./globals.css";

const APP_TITLE = "FlyCRM — Close Smarter, Not Harder";
const APP_DESCRIPTION =
  "Assign leads to your team, manage calendar follow-ups, track conversion analytics, and close deals faster from one calm CRM workspace.";

function resolveMetadataBase(): URL {
  const raw = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: resolveMetadataBase(),
    title: APP_TITLE,
    description: APP_DESCRIPTION,
    openGraph: {
      type: "website",
      siteName: "FlyCRM",
      title: APP_TITLE,
      description: APP_DESCRIPTION,
      images: [
        {
          url: "/images/og-cover.png",
          width: 1200,
          height: 630,
          alt: "FlyCRM — Close smarter, not harder",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: APP_TITLE,
      description: APP_DESCRIPTION,
      images: ["/images/og-cover.png"],
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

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
