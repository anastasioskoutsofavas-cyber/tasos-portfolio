// Runs after `next build`: fails if any built file carries a phone number or an email address.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { findLeaks } from "./check-out-lib.mjs";

const textFile = /\.(html|txt|js|css|json|xml|webmanifest)$/;
const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
// Next.js's own runtime mentions the tel: and mailto: schemes in its link handling, so in
// script files only real phone numbers and addresses count.
const linkKinds = new Set(["tel: link", "mailto: link"]);
const problems = walk("out")
  .filter((f) => textFile.test(f))
  .flatMap((f) => findLeaks(readFileSync(f, "utf8")).filter((k) => !(f.endsWith(".js") && linkKinds.has(k))).map((k) => `${f}: ${k}`));
if (problems.length) { console.error("Contact details found in the build:\n" + problems.join("\n")); process.exit(1); }
console.log("check-out: no phone numbers or email addresses in out/");
