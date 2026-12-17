// Prints the question log's report (asked-report-lib.mjs) for the .jsonl files in a folder. scripts/asked-report.sh
// downloads them from the server into a temporary folder first.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { report } from "./asked-report-lib.mjs";

const dir = process.argv[2];
if (!dir) {
  console.error("Usage: node scripts/asked-report.mjs <folder of .jsonl files>");
  process.exit(1);
}
const files = readdirSync(dir).filter((f) => f.endsWith(".jsonl")).sort();
console.log(report(files.flatMap((f) => readFileSync(join(dir, f), "utf8").split("\n"))));
