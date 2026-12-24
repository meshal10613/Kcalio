import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist_Mono, Space_Grotesk } from "next/font/google";
import { Providers } from "@/components/Providers";
import { AppShellSkeleton } from "@/components/skeletons/PageSkeletons";
import { AppLanguage } from "@/types/enum";
import { APP_NAME, APP_URL } from "@/lib/env";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_DESCRIPTION =
  "Your Calories, Under Control — Personal interactive Calorie & Nutrition Dashboard tailored for daily Bangladeshi and home-cooked meals, portion adjustments, and cooking-oil richness tracking.";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  manifest: "/manifest.webmanifest",
  applicationName: APP_NAME,
  title: {
    default: `${APP_NAME} — Your Calories, Under Control`,
    template: `%s | ${APP_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "calorie tracker",
    "Bangladeshi food calories",
    "nutrition dashboard",
    "macro tracker",
    "diet planner",
    "workout calorie burn",
    "BMI calculator",
    "BMR calculator",
    "Kcalio",
  ],
  authors: [{ name: APP_NAME }],
  creator: APP_NAME,
  publisher: APP_NAME,
  category: "Health & Fitness",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/logo/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/logo/favicon-48.png", sizes: "48x48", type: "image/png" },
    ],
    shortcut: "/logo/favicon-32.png",
    apple: "/logo/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: APP_URL,
    siteName: APP_NAME,
    title: `${APP_NAME} — Your Calories, Under Control`,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/logo/logo.webp",
        width: 1200,
        height: 630,
        alt: `${APP_NAME} — Your Calories, Under Control`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME} — Your Calories, Under Control`,
    description: SITE_DESCRIPTION,
    images: ["/logo/logo.webp"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={AppLanguage.EN}
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body className="min-h-full flex flex-col bg-background font-sans text-foreground selection:bg-primary/20">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: APP_NAME,
              url: APP_URL,
              description: SITE_DESCRIPTION,
              applicationCategory: "HealthApplication",
              operatingSystem: "Web",
            }),
          }}
        />
        <Suspense fallback={<AppShellSkeleton />}>
          <Providers>{children}</Providers>
        </Suspense>
      </body>
    </html>
  );
}
