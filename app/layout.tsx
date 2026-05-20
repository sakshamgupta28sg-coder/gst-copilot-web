import type { Metadata } from "next";
import { AUTH_ENABLED } from "@/lib/auth-config";
import "./globals.css";

export const metadata: Metadata = {
  title: "GST Copilot — AI-Powered GST Compliance for CAs & SMEs",
  description: "Parse invoices, detect GSTR-2B mismatches, and draft notice replies in seconds.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  if (AUTH_ENABLED) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { ClerkProvider } = require("@clerk/nextjs");
    return (
      <ClerkProvider>
        <html lang="en" className="h-full">
          <body className="min-h-full flex flex-col antialiased">{children}</body>
        </html>
      </ClerkProvider>
    );
  }

  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col antialiased">{children}</body>
    </html>
  );
}
