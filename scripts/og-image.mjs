// Usage: node scripts/og-image.mjs [base url]   (default: the dev server on :3100)
// The link-preview image (public/og.png, 1200×630): the home page's opening statement.
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3100";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(`${base}/`, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.addStyleTag({ content: "body > header{display:none} main{padding-top:0!important} .skip-link{display:none}" });
await page.locator("main > header").evaluate((el) => { el.style.minHeight = "630px"; });
await page.screenshot({ path: new URL("../public/og.png", import.meta.url).pathname });
await browser.close();
console.log("wrote public/og.png");
