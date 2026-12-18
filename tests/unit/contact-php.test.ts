import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Every test here starts PHP itself, which on a busy machine can take longer than vitest's 5 seconds:
// the time a test may take, never what it checks.
vi.setConfig({ testTimeout: 30_000 });

// The footer's handler (public/api/contact-lib.php), run through the PHP command line. Skipped where PHP isn't
// installed; the deploy runs these tests on a machine that has it.
const hasPhp = (() => {
  try {
    execFileSync("php", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

type Sent = { to: string; subject: string; body: string; headers: string };
type Answer = { result: { status: number; headers: string[]; body: string }; sent: Sent[] };

const SITE = "https://tasos.outboxed.net";
const config = { to: "owner@outboxed.invalid" };
const good = { topic: "role", other: "", message: "We're hiring a Staff Design Engineer.", name: "Ada Lovelace", email: "ada@lovelace.invalid", website: "", elapsed: "12000" };

let store: string;
beforeEach(() => (store = mkdtempSync(join(tmpdir(), "contact-"))));
afterEach(() => rmSync(store, { recursive: true, force: true }));

function handle(over: { server?: Record<string, string>; post?: Record<string, string>; config?: object | null; sendWorks?: boolean; now?: number } = {}): Answer {
  const input = {
    server: { REQUEST_METHOD: "POST", HTTP_ORIGIN: SITE, HTTP_ACCEPT: "application/json", REMOTE_ADDR: "203.0.113.7", ...over.server },
    post: over.post ?? good,
    config: over.config === undefined ? config : over.config,
    sendWorks: over.sendWorks ?? true,
    store,
    now: over.now ?? 1_800_000_000,
  };
  return JSON.parse(execFileSync("php", ["tests/php/handle.php"], { input: JSON.stringify(input) }).toString());
}
const json = (a: Answer) => JSON.parse(a.result.body);

describe.skipIf(!hasPhp)("the contact handler", () => {
  it("takes only a POST", () => {
    const a = handle({ server: { REQUEST_METHOD: "GET" } });
    expect(a.result.status).toBe(405);
    expect(a.result.headers).toContain("Allow: POST");
    expect(a.sent).toEqual([]);
  });

  it("refuses a post from another site", () => {
    const a = handle({ server: { HTTP_ORIGIN: "https://elsewhere.invalid" } });
    expect(a.result.status).toBe(403);
    expect(json(a)).toEqual({ ok: false });
    expect(a.sent).toEqual([]);
  });

  it("sends a good message to the owner, with the visitor's checked address only as Reply-To and a fixed subject", () => {
    const a = handle();
    expect([a.result.status, json(a)]).toEqual([200, { ok: true }]);
    expect(a.sent).toHaveLength(1);
    const [m] = a.sent;
    expect(m.to).toBe(config.to);
    expect(m.subject).toBe("Portfolio: a role");
    // Sent as the site, from its own host, which the domain's SPF lists; the settings may name another sender.
    expect(m.headers).toContain("From: Tasos's portfolio <no-reply@tasos.outboxed.net>");
    // Headers are plain ASCII: nothing in them needs encoding.
    expect(/^[\x20-\x7e\r\n]*$/.test(m.headers + m.subject)).toBe(true);
    expect(handle({ config: { ...config, from: "site@outboxed.invalid" } }).sent[0].headers).toContain("From: site@outboxed.invalid");
    expect(m.headers).toContain("Reply-To: ada@lovelace.invalid");
    expect(m.headers).toContain("Content-Type: text/plain; charset=UTF-8");
    // The name and the message go only in the body.
    expect(m.headers).not.toContain("Ada");
    expect(m.body).toContain("Ada Lovelace");
    expect(m.body).toContain("We're hiring a Staff Design Engineer.");
  });

  it("keeps the visitor's own words for something else in the body, never the subject", () => {
    const a = handle({ post: { ...good, topic: "other", other: "Speaking at a meetup\r\nBcc: x@y.invalid" } });
    expect(a.sent[0].subject).toBe("Portfolio: something else");
    expect(a.sent[0].headers).not.toContain("Bcc");
    expect(a.sent[0].body).toContain("Speaking at a meetup");
  });

  it("refuses an address or a name that could reach a header, and a topic not on the list", () => {
    for (const post of [
      { ...good, email: "ada@lovelace.invalid\r\nBcc: x@y.invalid" },
      { ...good, email: "not an address" },
      { ...good, name: "Ada\r\nBcc: x@y.invalid" },
      { ...good, name: "  " },
      { ...good, message: "" },
      { ...good, message: "x".repeat(5001) },
      { ...good, topic: "invoice" },
    ]) {
      const a = handle({ post });
      expect(a.result.status, JSON.stringify(post).slice(0, 80)).toBe(400);
      expect(json(a)).toEqual({ ok: false });
      expect(a.sent).toEqual([]);
    }
  });

  it("answers spam as if it were sent, and sends nothing: the trap, and a form sent within 3 seconds", () => {
    for (const post of [{ ...good, website: "https://spam.invalid" }, { ...good, elapsed: "900" }]) {
      const a = handle({ post });
      expect([a.result.status, json(a)]).toEqual([200, { ok: true }]);
      expect(a.sent).toEqual([]);
    }
    // Without JavaScript there's no time to check: the message goes.
    const { elapsed: _, ...noScript } = good;
    expect(handle({ post: noScript }).sent).toHaveLength(1);
  });

  it("sends at most 5 an hour from one address, kept only as a hash", () => {
    const sent = Array.from({ length: 6 }, (_, i) => handle({ now: 1_800_000_000 + i * 60 }).sent.length);
    expect(sent).toEqual([1, 1, 1, 1, 1, 0]);
    // Another visitor isn't held up, and an hour later the first can write again.
    expect(handle({ server: { REMOTE_ADDR: "198.51.100.4" } }).sent).toHaveLength(1);
    expect(handle({ now: 1_800_000_000 + 3700 }).sent).toHaveLength(1);
    const kept = readdirSync(store).map((f) => f + readFileSync(join(store, f), "utf8")).join("");
    expect(kept).not.toContain("203.0.113.7");
  });

  it("says it didn't go through when it can't send, or isn't set up", () => {
    expect([handle({ sendWorks: false }).result.status, json(handle({ sendWorks: false }))]).toEqual([500, { ok: false }]);
    for (const missing of [null, {}]) {
      const a = handle({ config: missing });
      expect([a.result.status, json(a), a.sent]).toEqual([500, { ok: false }, []]);
    }
  });

  it("redirects a form sent without JavaScript to the sent or the didn't-go-through page", () => {
    const html = { HTTP_ACCEPT: "text/html" };
    const sent = handle({ server: html });
    expect(sent.result.status).toBe(303);
    expect(sent.result.headers).toContain("Location: /contact/sent/");
    const failed = handle({ server: html, post: { ...good, email: "nope" } });
    expect(failed.result.status).toBe(303);
    expect(failed.result.headers).toContain("Location: /contact/failed/");
  });
});
