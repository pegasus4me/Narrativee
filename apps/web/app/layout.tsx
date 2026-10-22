import type { Metadata } from "next";
import localFont from "next/font/local";
import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import { Toaster } from "sonner";
import "./globals.css";
import { PostHogProvider } from "./components/providers/PostHogProvider";
import { QueryProvider } from "./components/providers/QueryProvider";
import { LanguageProvider } from "./components/providers/LanguageProvider";

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
});

const sfPro = localFont({
  src: [
    {
      path: "./fonts/SF-Pro-Rounded-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/SF-Pro-Rounded-Medium.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/SF-Pro-Rounded-Semibold.otf",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/SF-Pro-Rounded-Bold.otf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-sf-pro",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://narrativee.com"),
  title: {
    default: "Narrativee | AI Creative Strategist for Your Ads",
    template: "%s | Narrativee",
  },
  description:
    "A creative strategist for small businesses: Narrativee finds the angles your market responds to and turns them into ads built on your brand. You choose what runs.",
  alternates: { canonical: "/" },
  icons: {
    icon: { url: "/icon.png?v=eb971cce", type: "image/png" },
  },
  openGraph: {
    type: "website",
    url: "https://narrativee.com",
    siteName: "Narrativee",
    images: [
      {
        url: "/social-preview.png",
        width: 1200,
        height: 630,
        alt: "Narrativee — Your AI brand designer for social media and ads.",
      },
    ],
    title: "Narrativee | AI Creative Strategist for Your Ads",
    description:
      "Your full-time creative strategist: angles backed by your market, ads built on your brand, and you choose what runs.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Narrativee | AI Creative Strategist for Your Ads",
    description:
      "Your full-time creative strategist: angles backed by your market, ads built on your brand, and you choose what runs.",
    images: ["/social-preview.png"],
  },
};

/** Global providers and metadata shared by every application route. */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.ReactNode {
  return (
    <html lang="en" className="light">
      <body
        className={`${geistMono.variable} ${sfPro.variable}`}
        suppressHydrationWarning
      >
        <GoogleTagManager gtmId="GTM-5BCN3HMQ" />
        <GoogleAnalytics gaId="G-L8W7KEVHQ4" />
        <QueryProvider>
          <LanguageProvider>
            <PostHogProvider>
              {children}
              <Toaster />
            </PostHogProvider>
          </LanguageProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
