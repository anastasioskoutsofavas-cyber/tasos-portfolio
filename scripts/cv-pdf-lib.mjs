// The CV page's words, as the CV's PDF is made from them (scripts/cv-pdf.mjs) and as a browser test checks that the
// PDF is still the page's (tests/e2e/site.spec.ts).
import { createHash } from "node:crypto";

/**
 * The words of the CV page's main, one space between them, without the link to the PDF itself (data-pdf: its size
 * changes with every PDF). Run in the page, so it stands alone.
 * @param {Element} main
 * @returns {string}
 */
export function cvWords(main) {
  const copy = main.cloneNode(true);
  for (const own of copy.querySelectorAll("[data-pdf]")) own.remove();
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}

/**
 * A fingerprint of those words: the PDF keeps the one it was made from.
 * @param {string} words
 * @returns {string}
 */
export function fingerprint(words) {
  return createHash("sha256").update(words).digest("hex");
}
