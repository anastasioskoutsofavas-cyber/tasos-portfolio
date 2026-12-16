// Usage: node scripts/screenshots.mjs
// Screenshots of the live sites used in the case studies, saved as webp under public/work/.
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const shots = [
  ["https://www.samothraki.com/en", "samothraki/home.webp"],
  ["https://www.samothraki.com/en/book-your-stay-in-samothraki", "samothraki/stay.webp"],
  ["https://www.alexandroupolis.com/", "alexandroupolis/home.webp"],
  ["https://www.alexandroupolis.com/planner", "alexandroupolis/planner.webp"],
  ["https://lambent-alfajores-d0bafc.netlify.app/", "eucalyptus/docs.webp"],
  ["https://zeta-ds.webflow.io/", "zebra/hub.webp"],
];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
for (const [url, out] of shots) {
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 }).catch(() => page.waitForTimeout(3000));
  // Turn down cookie banners (the privacy-preserving choice) so they stay out of the picture.
  for (const label of ["Reject all", "Decline"]) {
    const button = page.getByRole("button", { name: label, exact: true });
    if (await button.count()) await button.first().click().catch(() => {});
  }
  await page.waitForTimeout(4000);
  // Close pop-ups that appear after a delay (e.g. the petition card on samothraki.com).
  for (let i = 0; i < 4; i++) {
    const visible = [];
    for (const b of await page.getByRole("button", { name: /^(close|dismiss|×)$/i }).all()) if (await b.isVisible()) visible.push(b);
    if (!visible.length) break;
    await visible[0].click({ force: true }).catch(() => {});
    await page.waitForTimeout(800);
  }
  await page.waitForTimeout(500);
  const png = await page.screenshot();
  const file = new URL(`../public/work/${out}`, import.meta.url).pathname;
  mkdirSync(dirname(file), { recursive: true });
  await sharp(png).webp({ quality: 75 }).toFile(file);
  console.log("saved", out);
}
await browser.close();
