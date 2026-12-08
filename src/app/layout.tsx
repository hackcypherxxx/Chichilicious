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
const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F3EEE3",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Chichilicious Puppies",
  title: {
    default: "Chichilicious Puppies — Thoughtfully Raised American Chihuahuas",
    template: "%s | Chichilicious Puppies",
  },
  description:
    "Discover home-raised American Chihuahua puppies from Chichilicious Puppies—documented veterinary health screening, gentle early socialization, smooth & long coat companions, and thoughtful family placement.",
  keywords: [
    "Chichilicious Puppies",
    "American Chihuahua puppies",
    "Chihuahua breeder",
    "long coat Chihuahua puppies",
    "smooth coat Chihuahua puppies",
    "health tested Chihuahua breeder",
    "home raised Chihuahua puppies",
    "Chihuahua puppies available",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "Chichilicious Puppies",
    title: "Chichilicious Puppies — Thoughtfully Raised American Chihuahuas",
    description:
      "Discover home-raised American Chihuahua puppies, documented veterinary health standards, parent pedigrees, and transparent family placement.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Chichilicious Puppies — Thoughtfully Raised American Chihuahuas",
    description:
      "Discover home-raised American Chihuahua puppies with documented veterinary health testing and thoughtful family placement.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  ...(googleSiteVerification
    ? {
        verification: {
          google: googleSiteVerification,
        },
      }
    : {}),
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
