import { IntentLink } from "@/components/IntentLink";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <main id="main" className="gutter" style={{ minHeight: "80vh", display: "grid", alignContent: "center", gap: "var(--space-8)" }}>
        <h1 className="display">This page isn’t here.</h1>
        <p>
          <IntentLink href="/" style={{ color: "var(--color-blue)", fontWeight: "var(--weight-bold)" }}>
            Back to the home page
          </IntentLink>
        </p>
      </main>
      <Footer />
    </>
  );
}
