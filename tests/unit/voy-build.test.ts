import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findLeaks } from "../../scripts/check-out-lib.mjs";
import { projects } from "@/content/projects";

// The owner is closing their Webflow account, so their Webflow build of Voy's home page is kept here, shown on the
// Voy Webflow page (18 Dec 2026). It is a copy of a real company's page: labelled as one, hidden from search, with
// nothing that reaches Voy or anyone else, and nothing left on Webflow's servers to vanish with the account.
const DIR = "public/work/voy-webflow/build";
const html = () => readFileSync(`${DIR}/index.html`, "utf8");

describe("the Voy build, kept as a copy", () => {
  it("is the Voy Webflow project's build, at its own address", () => {
    expect(projects.find((p) => p.slug === "voy-webflow")?.build?.src).toBe("/work/voy-webflow/build/index.html");
    expect(existsSync(`${DIR}/index.html`)).toBe(true);
  });

  it("says it is a copy, names Voy's own site, and keeps out of search", () => {
    const page = html();
    expect(page).toMatch(/<meta name="robots" content="noindex, nofollow">/);
    expect(page).toContain("My Webflow build of Voy’s home page, kept here as a copy. Voy’s own site is");
    expect(page).toMatch(/<a href="https:\/\/www\.joinvoy\.com\/" target="_blank" rel="noopener"[^>]*>joinvoy\.com<\/a>/);
    expect(page).toMatch(/<title>Voy’s home page, my Webflow build \(a copy\)<\/title>/);
    // Search engines would read this block as Voy speaking for itself.
    expect(page).not.toContain("application/ld+json");
  });

  it("holds no way to reach Voy's people: its phone and emails point to Voy's own site", () => {
    expect(findLeaks(html())).toEqual([]);
    expect(html()).not.toContain("3912 9885");
  });

  it("loads everything from here: nothing from Webflow, Finsweet or a CDN", () => {
    const page = html();
    const loads = [...page.matchAll(/<(?:script|link|img|source|iframe)\b[^>]*\s(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
    expect(loads.length).toBeGreaterThan(10);
    expect(loads.filter((u) => /^(https?:)?\/\//.test(u))).toEqual([]);
    expect(page).not.toMatch(/website-files\.com|cloudfront\.net|cdn\.jsdelivr\.net|finsweetcomponentsconfig/);
    // Links out go only to Voy's own site and the research it cites, and open in a new tab.
    const out = [...page.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>/g)];
    for (const [tag, href] of out) {
      expect(href, tag).toMatch(/^https:\/\/(www\.joinvoy\.com|preprints\.jmir\.org)\//);
      expect(tag, href).toContain('target="_blank"');
    }
  });

  it("keeps jQuery as the page asked for it, byte for byte, and the slider with its licence", () => {
    const page = html();
    const [, src, integrity] = page.match(/<script src="(js\/jquery[^"]+)"[^>]*integrity="([^"]+)"/)!;
    const sum = "sha256-" + createHash("sha256").update(readFileSync(`${DIR}/${src}`)).digest("base64");
    expect(sum).toBe(integrity);
    expect(page).toContain('src="js/rangeslider.js"');
    expect(readFileSync(`${DIR}/js/LICENSE-finsweet-attributes.txt`, "utf8")).toMatch(/Apache License[\s\S]*Version 2\.0/);
  });
});
