import type { Metadata } from "next";
import { DM_Serif_Display, Outfit, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Providers } from "./providers";
import { Analytics } from "@vercel/analytics/next"
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { CookieConsent } from "@/components/CookieConsent";
import { escapeJsonLd } from "@/lib/json-ld";

const dmSerif = DM_Serif_Display({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://splitpost.io";

const organisationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "SplitPost",
  url: "https://splitpost.io",
  logo: "https://splitpost.io/Logo/Icon/splitpost-app-icon-192.png",
  description:
    "Voice-enforced content repurposing tool that turns blog posts into platform-native social media content.",
  sameAs: [
    "https://x.com/SplitPostIO",
    "https://www.reddit.com/r/SplitPost/",
    "https://youtu.be/KyRzk0FtqNc",
  ],
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "SplitPost",
  url: "https://splitpost.io",
  publisher: {
    "@type": "Organization",
    name: "SplitPost",
    url: "https://splitpost.io",
  },
};

export const metadata: Metadata = {
  title: "SplitPost: Your words, not the AI's",
  description:
    "Turn your blog posts into platform-native content that sounds like you. SplitPost enforces your voice rules on every line.",
  metadataBase: new URL(BASE_URL),
  icons: {
    icon: "/Logo/Icon/splitpost-favicon.svg",
    apple: "/Logo/Icon/splitpost-app-icon-192.png",
  },
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "en_GB",
    url: BASE_URL,
    siteName: "SplitPost",
    title: "SplitPost: Your words, not the AI's",
    description:
      "Voice-enforced content repurposing. One post becomes platform-native content that actually sounds like you.",
    images: [
      {
        url: "/og/default.png",
        width: 1200,
        height: 630,
        alt: "SplitPost: voice-enforced content repurposing",
      },
    ],
  },
  alternates: {
    canonical: "./",
  },
  twitter: {
    card: "summary_large_image",
    title: "SplitPost: Your words, not the AI's",
    description:
      "Voice-enforced content repurposing. One post becomes platform-native content that actually sounds like you.",
    images: ["/og/default.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSerif.variable} ${outfit.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: escapeJsonLd(organisationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: escapeJsonLd(websiteSchema) }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-lg focus:bg-[var(--navy)] focus:px-4 focus:py-2 focus:text-white focus:text-sm focus:shadow-lg">
          Skip to content
        </a>
        <Script id="reddit-pixel" strategy="afterInteractive">
          {`!function(w,d){if(!w.rdt){var p=w.rdt=function(){p.sendEvent?p.sendEvent.apply(p,arguments):p.callQueue.push(arguments)};p.callQueue=[];var t=d.createElement("script");t.src="https://www.redditstatic.com/ads/pixel.js",t.async=!0;var s=d.getElementsByTagName("script")[0];s.parentNode.insertBefore(t,s)}}(window,document);rdt('init','a2_iwpe1wab7q0z');rdt('track','PageVisit');`}
        </Script>
        <Providers><div id="main-content">{children}</div></Providers>
        <AnalyticsTracker />
        <CookieConsent />
        <Analytics />
      </body>
    </html>
  );
}
