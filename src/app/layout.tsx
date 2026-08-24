import type { Metadata } from "next";
import { Geist, Geist_Mono, Cairo } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { I18nInit } from "@/components/shared/i18n-init";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cairo = Cairo({
  variable: "--font-arabic",
  subsets: ["arabic", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bosy Affiliate — Reseller & Commission Order Platform",
  description: "Manage products, marketers, orders, commissions, and payouts in one unified platform. Built for the Egyptian market.",
  keywords: ["Bosy", "Affiliate", "Reseller", "Commission", "Egypt", "EGP", "Marketplace", "بوسي", "تسويق", "عمولة"],
  authors: [{ name: "Bosy Affiliate" }],
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${cairo.variable} antialiased bg-background text-foreground`}
      >
        <I18nInit />
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
