import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { site } from "@/content/site";
import { tokens, tokensToCss } from "@/tokens/tokens";
import "./globals.css";

// Inter is downloaded at build time and served from this site: no requests go to Google.
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.role}`, template: `%s · ${site.name}` },
  description:
    "Design Engineer who designs and writes the code. Design systems for Trainline, Zebra Technologies and Eucalyptus; AI Code Components at Voy; samothraki.com, end to end.",
  openGraph: { type: "website", siteName: site.name, locale: "en_GB", images: ["/og.png"] },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={inter.variable}>
      <head>
        {/* A hoisted style (href + precedence): React places it as a resource, not by position, so a style a tool
            injects into the head (Ship Studio's preview adds one) can't be mistaken for it while hydrating. */}
        <style href="tokens" precedence="default">
          {tokensToCss(tokens)}
        </style>
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
