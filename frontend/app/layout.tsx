import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/karla";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = { title: "Form Builder with AI Automation | Typeformly", description: "Beautiful, conversational forms." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
