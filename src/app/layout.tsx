import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { MotionProvider } from "@/components/motion/EditorialMotion";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const cormorant = localFont({
  src: [
    {
      path: "../assets/fonts/cormorant-garamond-normal.woff2",
      weight: "300 600",
      style: "normal",
    },
    {
      path: "../assets/fonts/cormorant-garamond-italic.woff2",
      weight: "300 600",
      style: "italic",
    },
  ],
  display: "swap",
  variable: "--font-cormorant",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const dmSans = localFont({
  src: [
    {
      path: "../assets/fonts/dm-sans-normal.woff2",
      weight: "400 700",
      style: "normal",
    },
  ],
  display: "swap",
  variable: "--font-dm-sans",
  fallback: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F3EEE3",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Chichilicious Puppies — Thoughtfully Raised American Chihuahuas",
    template: "%s | Chichilicious Puppies",
  },
  description:
    "Discover our American Chihuahua puppies and learn about the veterinary standards, home socialization, and thoughtful family placement behind every little companion.",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Chichilicious Puppies",
    title: "Chichilicious Puppies — A Little Companion. A Lifetime of Love.",
    description:
      "Discover our American Chihuahua puppies and learn about the care, attention, and thoughtful placement behind every little companion.",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${cormorant.variable} ${dmSans.variable}`}
    >
      <body className="min-h-screen bg-cream font-sans text-ink antialiased selection:bg-cream-subtle selection:text-ink">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <MotionProvider>{children}</MotionProvider>
        {plausibleDomain ? (
          <Script
            defer
            data-domain={plausibleDomain}
            src="https://plausible.io/js/script.js"
            strategy="afterInteractive"
          />
        ) : null}
      </body>
    </html>
  );
}
