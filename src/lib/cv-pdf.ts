import made from "@/content/cv-pdf.json";

/**
 * The CV as a PDF to download: the CV page printed (scripts/cv-pdf.mjs, after a build), among the site's files. Its
 * link says what it is and its size, as the Word-ASCII skill's zip's does.
 */
export const cvPdf = {
  href: made.href,
  bytes: made.bytes,
  label: `Download the CV (PDF, ${Math.round(made.bytes / 1000)} KB)`,
};
