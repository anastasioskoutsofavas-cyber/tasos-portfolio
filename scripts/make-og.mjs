// Renders the link-preview image (public/og.png, 1200×630) from the site's own pieces: the word-portrait on the
// light page, in black and white as the site draws it, and the hero's dark Terminal window over it with the headline's first sentence set large, so it reads
// at LinkedIn's small card size (about 552×289). Run after changing the look: node scripts/make-og.mjs
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { tokens } from "../src/tokens/tokens.ts";

const root = resolve(".");
const font = (w) => `@font-face{font-family:"JetBrains Mono";font-weight:${w};src:url("file://${root}/public/fonts/jetbrains-mono-latin-${w}.woff2") format("woff2")}`;
const a = tokens.ansi;
const html = `<!doctype html><meta charset="utf-8"><style>
${[400, 500, 700].map(font).join("")}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:${tokens.color.paper}}
.portrait{position:absolute;right:-40px;top:-20px;height:690px;opacity:.55;filter:grayscale(1) brightness(1.045) contrast(1.15);mix-blend-mode:multiply}
.win{position:absolute;left:64px;bottom:64px;width:700px;border-radius:16px;background:#1e1e1e;color:${tokens.color["editor-text"]};
  box-shadow:0 0 0 1px rgb(0 0 0/.5),inset 0 0 0 1px rgb(255 255 255/.14),0 30px 80px rgb(0 0 0/.35);font:500 30px/44px "JetBrains Mono",monospace}
.bar{position:relative;height:48px;display:flex;align-items:center;padding:0 18px;border-bottom:1px solid rgb(255 255 255/.14)}
.bar i{width:15px;height:15px;border-radius:50%;margin-right:9px;background:${tokens.window.close}}
.bar i:nth-child(2){background:${tokens.window.minimise}}.bar i:nth-child(3){background:${tokens.window.zoom}}
.title{position:absolute;left:0;right:0;text-align:center;font:700 19px/1 -apple-system,"SF Pro Text",system-ui,sans-serif;color:rgb(255 255 255/.85)}
.body{padding:26px 30px 30px}
h1{margin:0 0 30px;padding-left:2ch;position:relative;font:inherit}
h1::before{content:"●";position:absolute;left:0}
h1 b{font-weight:inherit;color:${tokens.dark.action};text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:2px}
.input{display:flex;gap:1ch;padding:8px 0;border-block:1.5px solid ${tokens.color["editor-gutter"]};color:${tokens.color["editor-gutter"]}}
.input::before{content:"❯";color:${tokens.color["editor-text"]}}
.cur{display:inline-block;width:1ch;height:36px;vertical-align:-6px;background:${tokens.color["editor-gutter"]}}
.status{margin-top:22px;font-size:22px;line-height:28px;color:${tokens.color["editor-gutter"]}}
.y{color:${a.yellow.dark}}.c{color:${a.cyan.dark}}.g{color:${a.green.dark}}
</style>
<img class="portrait" src="file://${root}/public/hero/portrait-1200.webp" alt="">
<div class="win"><div class="bar"><i></i><i></i><i></i><span class="title">Tasos — AI-first Design Engineer</span></div>
<div class="body"><h1>Hello! I’m an <b>AI-first Design Engineer</b> and the founder of Outboxed.</h1>
<div class="input">ask me anything<span class="cur"></span></div>
<div class="status"><span class="y">written answers</span> · <span class="c">~/portfolio</span> · <span class="g">open to work</span></div></div></div>`;

const tmp = resolve("node_modules/.cache/og.html");
writeFileSync(tmp, html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`file://${tmp}`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "public/og.png" });
await browser.close();
console.log("wrote public/og.png");
