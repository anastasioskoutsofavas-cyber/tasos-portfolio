// Usage: node scripts/prepare-images.mjs <folder of the Webflow export's images>
// Converts each project's original preview (scripts/preview-sources.json maps slug → file)
// to public/previews/<slug>.webp, at most 1600px wide.
import { readFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const [srcDir] = process.argv.slice(2);
if (!srcDir) throw new Error("Usage: node scripts/prepare-images.mjs <export images folder>");
const map = JSON.parse(readFileSync(new URL("./preview-sources.json", import.meta.url), "utf8"));
const outDir = new URL("../public/previews/", import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
for (const [slug, file] of Object.entries(map)) {
  const src = join(srcDir, file);
  if (!existsSync(src)) { console.error(`missing: ${slug} ← ${file}`); process.exitCode = 1; continue; }
  // animated: false keeps only the first frame of the Outboxed GIF.
  await sharp(src, { animated: false }).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 72 }).toFile(join(outDir, `${slug}.webp`));
}
console.log(`previews written to ${outDir}`);
