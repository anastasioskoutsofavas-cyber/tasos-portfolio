// Renders the site's icon (src/app/icon.svg) into the two files browsers also look for: favicon.ico (16, 32 and
// 48px, for older browsers) and apple-icon.png (180px, for a phone's home screen, which rounds its own corners, so
// the square is drawn to the edges). Run after changing icon.svg: node scripts/make-icons.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const svg = readFileSync("src/app/icon.svg", "utf8");
// The home-screen icon fills its square: iOS rounds the corners itself.
const square = svg.replace(/<rect x="1" y="1" width="30" height="30" rx="7"/, '<rect x="0" y="0" width="32" height="32" rx="0"').replace(/<rect x="1.5"[^>]*\/>\n?/, "");

const browser = await chromium.launch();
const page = await browser.newPage();
async function png(source, size) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${source}`);
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}

writeFileSync("src/app/apple-icon.png", await png(square, 180));

// An .ico is a small directory of images; modern ones hold PNGs as they are.
const sizes = [16, 32, 48];
const images = [];
for (const s of sizes) images.push(await png(svg, s));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(0, 0);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s, e);
  head.writeUInt8(s, e + 1);
  head.writeUInt16LE(1, e + 4);
  head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(images[i].length, e + 8);
  head.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([head, ...images]));
await browser.close();
console.log("wrote src/app/apple-icon.png and src/app/favicon.ico");
