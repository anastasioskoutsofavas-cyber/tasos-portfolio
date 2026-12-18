import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import cv from "@/content/cv.json";
import { cvPdf } from "@/lib/cv-pdf";
import { printout } from "@/lib/printouts";
import { ask } from "@/lib/ask";

/** The PDF as the site serves it: a file in public/ (made by scripts/cv-pdf.mjs from the built CV page). */
const where = () => join(process.cwd(), "public", cvPdf.href);

// The owner: "CV printout < no do it and user can download it".
describe("the CV's PDF", () => {
  it("is a PDF among the site's files, named for whose CV it is, the size its link says", () => {
    expect(cvPdf.href).toBe("/downloads/tasos-koutsofavas-cv.pdf");
    expect(readFileSync(where()).subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(statSync(where()).size).toBe(cvPdf.bytes);
    expect(cvPdf.label).toBe(`Download the CV (PDF, ${Math.round(cvPdf.bytes / 1000)} KB)`);
  });

  it("links only where the CV page links, and holds no email or phone link", () => {
    const raw = readFileSync(where()).toString("latin1");
    expect(raw).not.toMatch(/mailto:|tel:/);
    const uris = [...raw.matchAll(/\/URI\s*\(([^)]*)\)/g)].map((m) => m[1]);
    expect(uris.length).toBeGreaterThan(0);
    for (const u of uris) expect(cv.links.map((l) => l.url), u).toContain(u);
  });

  it("is offered in the CV's printout straight after its summary, as a file to download", () => {
    const body = printout("/cv/")!.body;
    expect(body[0]).toEqual({ p: [cv.summary] });
    expect(body[1]).toEqual({ links: [{ label: cvPdf.label, href: cvPdf.href, download: true }] });
  });

  it("is what download cv, cv pdf or pdf prints: the CV, with its PDF first", () => {
    for (const q of ["download cv", "download the cv", "download my cv as a pdf", "cv pdf", "pdf", "get the cv", "download resume"]) {
      const r = ask(q);
      expect(r.kind === "show" && r.href, q).toBe("/cv/");
    }
    // Asked as a question, it is the CV's written answer, which says there's a PDF.
    const asked = ask("can i download your cv?");
    expect(asked.kind === "answer" && asked.entry.answer, "a question").toMatch(/PDF/);
  });
});
