// Usage: node scripts/export-cv.mjs <path to jobhunter master.json> <output json>
// Reads only master.json. The private contact file next to it is never read.
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { toPublicCv } from "./export-cv-lib.mjs";

const [input, output] = process.argv.slice(2);
if (!input || !output || basename(input) !== "master.json") {
  console.error("Usage: node scripts/export-cv.mjs <.../master.json> <output.json>");
  process.exit(1);
}
writeFileSync(output, JSON.stringify(toPublicCv(JSON.parse(readFileSync(input, "utf8"))), null, 2) + "\n");
console.log(`wrote ${output}`);
