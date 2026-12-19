import type { Metadata } from "next";
import { IntentLink } from "@/components/IntentLink";
import { Footer } from "@/components/Footer";

/** Where the footer's questions land without JavaScript, once the handler has sent them. Not for search engines. */
export const metadata: Metadata = { title: "Sent", robots: { index: false } };

export default function Sent() {
  return (
    <>
      <main id="main" className="gutter" style={{ minHeight: "60vh", display: "grid", alignContent: "center", gap: "var(--space-8)" }}>
        <h1 className="display">Sent</h1>
        <p>Thanks, it’s in my inbox. I’ll reply soon.</p>
        <p>
          <IntentLink href="/" style={{ color: "var(--color-action)", fontWeight: "var(--weight-bold)" }}>
            Back to the home page
          </IntentLink>
        </p>
      </main>
      <Footer />
    </>
  );
}
