// Draws the portrait's still pictures (public/hero/portrait-{600,800,1200}.webp) from the site's own canvas: the
// portrait at rest on the light page, as the engine draws it under reduced motion, its 60% strength included, so the
// page shows the still at full opacity. The still is what paints first, and all there is without JavaScript.
// Run after changing the portrait's look, on a fresh build: npm run build && node scripts/render-portrait-stills.mjs
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const PORT = 4322;
const server = spawn(process.execPath, ["scripts/serve-out.mjs", String(PORT)], { stdio: "ignore" });
try {
  for (let tries = 0; ; tries++) {
    try {
      if ((await fetch(`http://localhost:${PORT}/`)).ok) break;
    } catch {}
    if (tries > 50) throw new Error(`the site did not start on port ${PORT}`);
    await new Promise((r) => setTimeout(r, 100));
  }
  const browser = await chromium.launch();
  // Each size at one device pixel ratio: the engine draws at up to 2.
  for (const [size, dpr] of [
    [600, 1],
    [800, 2],
    [1200, 2],
  ]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr, reducedMotion: "reduce" });
    await page.goto(`http://localhost:${PORT}/`);
    // The portrait's square at the still's size, in the page's corner.
    const side = size / dpr;
    await page.addStyleTag({
      content: `main header figure{position:fixed!important;inset:0 auto auto 0!important;width:${side}px!important;height:${side}px!important;transform:none!important}`,
    });
    await page.locator("main header figure[data-drawn]").waitFor();
    await page.waitForFunction((n) => document.querySelector("main header canvas")?.width === n, size);
    await page.evaluate(() => document.fonts.load('400 16px "JetBrains Mono"'));
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const url = await page.evaluate((n) => {
      const square = document.createElement("canvas");
      square.width = n;
      square.height = n;
      square.getContext("2d").drawImage(document.querySelector("main header canvas"), 0, 0, n, n, 0, 0, n, n);
      return square.toDataURL("image/webp", 0.9);
    }, size);
    writeFileSync(`public/hero/portrait-${size}.webp`, Buffer.from(url.split(",")[1], "base64"));
    console.log(`wrote public/hero/portrait-${size}.webp`);
    await page.close();
  }
  await browser.close();
} finally {
  server.kill();
}
