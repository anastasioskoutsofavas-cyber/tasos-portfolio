// The deploy's last step before uploading: writes the contact handler's settings from .env, into the built site,
// after the build has checked it for addresses. The address lives only in .env and on the server; this prints none.
//
//   node scripts/write-contact-config.mjs out/api/contact-config.php [--required]
//
// CONTACT_TO is the recipient; CONTACT_FROM, optional, the sender (the handler defaults to the site's own).
// With --required (the live upload) a missing CONTACT_TO stops the deploy; without it, it only warns.
import { writeFileSync } from "node:fs";

const [file, flag] = process.argv.slice(2);
const required = flag === "--required";
// One plain address: nothing that could end the PHP string or reach a mail header as a second line or address.
const plain = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const { CONTACT_TO: to = "", CONTACT_FROM: from = "" } = process.env;

if (!to) {
  const say = "The contact form has no recipient: add a line CONTACT_TO=your address to .env.";
  if (required) {
    console.error(`${say} Nothing was uploaded.`);
    process.exit(1);
  }
  console.log(`${say} The live upload will stop until it's there.`);
  process.exit(0);
}
if (!plain.test(to) || (from && !plain.test(from))) {
  console.error("CONTACT_TO and CONTACT_FROM in .env must each be one plain address. Nothing was written.");
  process.exit(1);
}
const settings = from ? `['to' => '${to}', 'from' => '${from}']` : `['to' => '${to}']`;
writeFileSync(file, `<?php return ${settings};\n`, { mode: 0o640 });
console.log("Contact settings written from .env.");
