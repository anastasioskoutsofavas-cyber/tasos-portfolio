import type { Metadata } from "next";
import { preload } from "react-dom";
import { site } from "@/content/site";
import { InputModality } from "@/components/InputModality";
import { SiteNav } from "@/components/SiteNav";
import { Terminal } from "@/components/hero/Terminal";
import { GREETING_SCRIPT } from "@/lib/greeting";
import { CARD } from "@/lib/page-meta";
import { MATCH_SCRIPT } from "@/lib/terminal-match";
import { THEME_SCRIPT } from "@/lib/theme";
import { VIEW_SCRIPT } from "@/lib/work-view";
import { tokens, tokensToCss } from "@/tokens/tokens";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.role}`, template: `%s · ${site.name}` },
  description:
    "Design Engineer who designs and writes the code. Design systems for Trainline, Zebra Technologies and Eucalyptus; AI Code Components at Voy; samothraki.com, end to end.",
  // Each page adds its own address to the card (src/lib/page-meta.ts).
  openGraph: CARD,
  twitter: { card: "summary_large_image" },
};

/** The site's font (see globals.css). Only the 500 is preloaded: the hero's words, the first thing read, use it. */
const FONT_PRELOAD = "/fonts/jetbrains-mono-latin-500.woff2";

export default function RootLayout({ children }: LayoutProps<"/">) {
  // crossOrigin is required: font fetches are CORS, and a preload without it is thrown away and fetched again.
  preload(FONT_PRELOAD, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    // Light until the visitor switches dark mode on, the terminal the page's opposite until they fill its circle, and the
    // work a list until they pick its cards: the scripts at the top of the body apply their choices before the first
    // paint, so <html> may differ from the static page by those attributes.
    <html lang="en-GB" data-theme="light" suppressHydrationWarning>
      <head>
        {/* A hoisted style (href + precedence): React places it as a resource, not by position, so a style a tool
            injects into the head (Ship Studio's preview adds one) can't be mistaken for it while hydrating. */}
        <style href="tokens" precedence="default">
          {tokensToCss(tokens)}
        </style>
      </head>
      <body>
        {/* The visitor's choices, set on <html> before anything below is drawn. They open the body, not the head: React
            matches the elements it expects in the head in order, and a tool that adds scripts of its own there, with
            line breaks between them (Ship Studio's preview does), stopped it at the first line break, so it built the
            whole page again. The head now holds only what React places by name. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: MATCH_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: VIEW_SCRIPT }} />
        <InputModality />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {/* The title bar and the Terminal window stay as they are from page to page. */}
        <SiteNav />
        <Terminal />
        {/* The greeting's first words by the visitor's time of day, set before the first paint (src/lib/greeting.ts). */}
        <script dangerouslySetInnerHTML={{ __html: GREETING_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
