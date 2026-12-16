// Patterns for contact details that must never reach the public site.
const checks = [
  ["phone number", /(?<![\d.])(?:\+44\s?7\d{3}|07\d{3})\s?\d{3}\s?\d{3}(?!\d)/],
  ["tel: link", /tel:/i],
  ["mailto: link", /mailto:/i],
  ["email address", /[\w.+-]+@[\w-]+\.(?:com|net|org|co\.uk|co|uk|gr|io|me|eu)\b/i],
];

/** Returns the kinds of contact detail found in the text (empty when clean). */
export function findLeaks(text) {
  return checks.filter(([, re]) => re.test(text)).map(([name]) => name);
}
