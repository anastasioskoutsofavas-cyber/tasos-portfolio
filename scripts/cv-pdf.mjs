// Makes the CV's PDF: the built CV page (out/cv/) printed by Chromium as its print styles lay it out, into the site's
// files (public/downloads/), and what the site says of it (src/content/cv-pdf.json): where it is, its size, and the
// fingerprint of the page's words it was made from. A browser test fails once the page's words have changed since.
// Whenever the CV changes: npm run build, npm run cv:pdf, build again (the link says the new size), commit both files.
import { createRequire } from "node:module";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { findLeaks } from "./check-out-lib.mjs";
import { cvWords, fingerprint } from "./cv-pdf-lib.mjs";

const HREF = "/downloads/tasos-koutsofavas-cv.pdf";
// The built site, read from out/ by the browser itself: no server and no port.
const ORIGIN = "http://cv.local";
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain",
  ".json": "application/json",
};
const fail = (why) => {
  console.error(`cv-pdf: ${why}`);
  process.exit(1);
};

if (!existsSync("out/cv/index.html")) fail("no built CV page: npm run build first.");
const { chromium } = createRequire(import.meta.url)("@playwright/test");
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ colorScheme: "light", reducedMotion: "reduce" });
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    // Only the built site: nothing from elsewhere, and none of its PHP.
    if (url.origin !== ORIGIN || url.pathname.startsWith("/api/")) return route.abort();
    let file = join("out", decodeURIComponent(url.pathname));
    if (url.pathname.endsWith("/")) file = join(file, "index.html");
    if (!existsSync(file) || !statSync(file).isFile()) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? "application/octet-stream" });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(`${ORIGIN}/cv/`, { waitUntil: "load" });

  // No contact detail goes into the PDF. The page has none (the build's check-out.mjs), and what is printed is checked
  // again here, as nothing reads the PDF's words back.
  const main = page.locator("main");
  const leaks = findLeaks(await main.evaluate((m) => m.outerHTML));
  if (await page.locator('main a[href^="mailto:"], main a[href^="tel:"]').count()) leaks.push("a mailto: or tel: link");
  if (leaks.length) fail(`contact details on the CV page: ${leaks.join(", ")}`);

  const words = await main.evaluate(cvWords);
  const site = new URL(await page.locator('meta[property="og:image"]').getAttribute("content")).host;
  const muted = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-muted").trim());
  await page.emulateMedia({ media: "print" });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  // A4 at 85%: the page's own type, a little smaller, as a CV is set. Its address and page count at the foot of each.
  const pdf = await page.pdf({
    format: "A4",
    scale: 0.85,
    margin: { top: "14mm", right: "14mm", bottom: "16mm", left: "14mm" },
    printBackground: false,
    tagged: true,
    outline: true,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: `<div style="width:100%;margin:0 14mm;display:flex;justify-content:space-between;font:7.5px Menlo,monospace;color:${muted}"><span>${site}/cv/</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
  });
  writeFileSync(join("public", HREF), pdf);
  writeFileSync("src/content/cv-pdf.json", `${JSON.stringify({ href: HREF, bytes: pdf.length, words: fingerprint(words) }, null, 2)}\n`);
  console.log(`cv-pdf: ${HREF}, ${pdf.length} bytes, from the CV page's words ${fingerprint(words).slice(0, 12)}`);
} finally {
  await browser.close();
}
