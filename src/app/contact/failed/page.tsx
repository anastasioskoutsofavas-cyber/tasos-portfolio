import type { Metadata } from "next";
import { site } from "@/content/site";
import { Footer } from "@/components/Footer";

/** Where the footer's questions land without JavaScript when the handler couldn't send them. Not for search engines. */
export const metadata: Metadata = { title: "Not sent", robots: { index: false } };

export default function Failed() {
  return (
    <>
      <main id="main" className="gutter" style={{ minHeight: "60vh", display: "grid", alignContent: "center", gap: "var(--space-8)" }}>
        <h1 className="display">It didn’t go through</h1>
        <p>
          Nothing was sent.{" "}
          <a href="#contact" style={{ color: "var(--color-action)", fontWeight: "var(--weight-bold)" }}>
            Try again
          </a>{" "}
          with the questions below, or message me on{" "}
          <a href={site.linkedin} target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-action)" }}>
            LinkedIn<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          .
        </p>
      </main>
      <Footer />
    </>
  );
}
