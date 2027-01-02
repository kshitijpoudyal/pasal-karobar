import type { Metadata, Viewport } from "next";
import { Mukta } from "next/font/google";
import Script from "next/script";

import { AppProviders } from "@/providers/app-providers";
import "@/styles/globals.css";

const mukta = Mukta({
  subsets: ["latin", "devanagari"],
  variable: "--font-mukta",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Pasal Karobar",
    template: "%s | Pasal Karobar",
  },
  description: "Pasal Karobar — tablet-first business ledger.",
  applicationName: "Pasal Karobar",
  appleWebApp: {
    capable: true,
    title: "Pasal Karobar",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf9f3" },
    { media: "(prefers-color-scheme: dark)", color: "#1e3a5f" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${mukta.variable} light`} suppressHydrationWarning>
      <body className="font-body font-normal antialiased">
        <AppProviders>{children}</AppProviders>
        {/* Counts public page views without cookies. Add new signed-in routes to data-skip. */}
        <Script
          src="https://admin.kshitijstudio.com/count.js"
          strategy="afterInteractive"
          data-skip="/activity /customers /settings /staff-manager"
        />
      </body>
    </html>
  );
}
