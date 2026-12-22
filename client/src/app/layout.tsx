import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/Providers";
import { APP_NAME } from "@/lib/env";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} — Personal Calorie & Nutrition Dashboard`,
    template: `%s | ${APP_NAME}`,
  },
  description:
    "Personal interactive Calorie & Nutrition Dashboard tailored for daily Bangladeshi and home-cooked meals, portion adjustments, and cooking-oil richness tracking.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-primary/20">
        <Suspense fallback={<div className="min-h-screen bg-background" />}>
          <Providers>{children}</Providers>
        </Suspense>
      </body>
    </html>
  );
}
