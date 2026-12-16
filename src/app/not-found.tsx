import Link from "next/link";
import { Nav } from "@/components/Nav";

export default function NotFound() {
  return (
    <>
      <Nav />
      <main id="main" className="gutter" style={{ minHeight: "80vh", display: "grid", alignContent: "center", gap: "var(--space-8)" }}>
        <h1 className="display">This page isn’t here.</h1>
        <p>
          <Link href="/" style={{ color: "var(--color-blue)", fontWeight: "var(--weight-bold)" }}>
            Back to the home page
          </Link>
        </p>
      </main>
    </>
  );
}
