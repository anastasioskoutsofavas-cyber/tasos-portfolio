import { site } from "@/content/site";
import type { AskResult } from "@/lib/ask";

/**
 * The question log: each question typed at the terminal's prompt goes to the server with the name of the answer it got
 * (public/api/asked-lib.php), so the owner can read what visitors ask and write what's missing
 * (scripts/asked-report.sh). Only from the live site, never what the message form asks, and never who asked: the
 * question loses any email address, phone number or link here first, and again on the server. The terminal says so
 * under its greeting, before anyone types.
 */
export const LIVE_HOST = new URL(site.url).hostname;
export const ASKED_URL = "/api/asked.php";

/** Characters of a question kept, as the server keeps them (asked-lib.php's ASKED_MAX_KEPT). */
const KEPT = 300;

export type AskedLine = { q: string; a: string };

/**
 * A question as it is kept: one line of at most 300 characters, an email address, a phone number (seven digits or
 * more) or a link each replaced by a word in brackets. A year or a count stays: it is part of the question. The server
 * does the same (asked_scrub), whatever a page sends.
 */
export function scrub(text: string): string {
  const cleaned = text
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
    .replace(/\b(?:https?:\/\/|www\.)\S*[^\s.,!?;:)]/gi, "[link]")
    .replace(/\+?\d[\d\s().-]{5,}\d/g, (m) => ((m.match(/\d/g)?.length ?? 0) >= 7 ? "[number]" : m))
    .replace(/[\u0000-\u001f\u007f\s]+/g, " ")
    .trim();
  return Array.from(cleaned).slice(0, KEPT).join("").trimEnd();
}

/** The name the log gives an answer: a written answer's id, a page here, a site elsewhere, a command, or none. */
function answerName(r: AskResult): string {
  if (r.kind === "answer") return r.entry.id;
  if (r.kind === "command") return `cmd:${r.command}`;
  if (r.kind === "go") return r.external ? `out:${new URL(r.href).hostname.replace(/^www\./, "")}` : `go:${r.href}`;
  // Printed in the terminal, a page is named as it was when it opened, so the report reads as it did.
  if (r.kind === "show") return r.href === "/work/" ? "cmd:work" : r.href === "/cv/" ? "cmd:cv" : `go:${r.href}`;
  return "none";
}

/** The line the log keeps for a question and the answer it got: null away from the live site, or for no question. */
export function asked(question: string, result: AskResult, host: string): AskedLine | null {
  if (host !== LIVE_HOST) return null;
  const q = scrub(question);
  return q ? { q, a: answerName(result) } : null;
}

/** Sends the line while the page goes on: nothing waits for it, and a failure is silent. */
export function sendAsked(line: AskedLine) {
  try {
    void fetch(ASKED_URL, { method: "POST", body: new URLSearchParams(line), keepalive: true, credentials: "omit" }).catch(() => {});
  } catch {
    // No fetch here: the question just isn't kept.
  }
}
