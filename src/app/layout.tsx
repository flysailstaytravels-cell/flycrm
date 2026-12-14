import type { Metadata } from "next";
import { headers } from "next/headers";
import { Toaster } from "sonner";
import { MotionProvider } from "@/components/providers/MotionProvider";
import "./globals.css";

const APP_TITLE = "FlyCRM — Close Smarter, Not Harder";
const APP_DESCRIPTION =
  "Assign leads to your team, manage calendar follow-ups, track conversion analytics, and close deals faster from one calm CRM workspace.";
const FALLBACK_PRODUCTION_URL = "https://crm.flysailstaytravels.com";

async function resolveMetadataBase(): Promise<URL> {
  try {
    const reqHeaders = await headers();
    const rawHost =
      reqHeaders.get("x-forwarded-host") || reqHeaders.get("host");
    const host = rawHost?.split(",")[0]?.trim();
    if (host && !host.startsWith("localhost") && !host.startsWith("127.0.0.1")) {
      const proto =
        reqHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
      return new URL(`${proto}://${host}`);
    }
    if (host) {
      return new URL(`http://${host}`);
    }
  } catch {
    // Fallback outside request context (e.g. build-time static pages)
  }

  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (
    configured &&
    !configured.includes("localhost") &&
    !configured.includes("127.0.0.1")
  ) {
    try {
      return new URL(configured);
    } catch {
      // Ignore malformed env value
    }
  }

  const vercelUrl =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercelUrl) {
    return new URL(`https://${vercelUrl}`);
  }

  return new URL(FALLBACK_PRODUCTION_URL);
}

export async function generateMetadata(): Promise<Metadata> {
  const metadataBase = await resolveMetadataBase();

  return {
    metadataBase,
    title: APP_TITLE,
    description: APP_DESCRIPTION,
    openGraph: {
      type: "website",
      url: "/",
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
