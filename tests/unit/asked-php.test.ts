import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Every test here starts PHP itself, which on a busy machine can take longer than vitest's 5 seconds:
// the time a test may take, never what it checks.
vi.setConfig({ testTimeout: 30_000 });

// The question log's handler (public/api/asked-lib.php), run through the PHP command line, as the contact handler's
// tests run theirs. Skipped where PHP isn't installed; the deploy runs these tests on a machine that has it.
const hasPhp = (() => {
  try {
    execFileSync("php", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

const SITE = "https://tasos.outboxed.net";
const NOW = 1_800_000_000; // 2027-01-15, 08:00 UTC
const ADDRESS = "203.0.113.7";

let root: string;
let store: string;
let counts: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "asked-"));
  store = join(root, "asked");
  counts = join(root, "counts");
  mkdirSync(counts);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

type Answer = { status: number; headers: string[] };
function handle(over: { server?: Record<string, string | undefined>; post?: Record<string, string>; now?: number } = {}): Answer {
  const server = Object.fromEntries(
    Object.entries({ REQUEST_METHOD: "POST", HTTP_ORIGIN: SITE, REMOTE_ADDR: ADDRESS, ...over.server }).filter(([, v]) => v !== undefined),
  );
  const input = { server, post: over.post ?? { q: "what is your process?", a: "process" }, store, counts, now: over.now ?? NOW };
  return JSON.parse(execFileSync("php", ["tests/php/asked.php"], { input: JSON.stringify(input) }).toString());
}
const month = () => join(store, "2027-01.jsonl");
const kept = () => (existsSync(month()) ? readFileSync(month(), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);

describe.skipIf(!hasPhp)("the question log's handler", () => {
  it("keeps the question, the day and the answer's name, and nothing else: no address, no time, no browser", () => {
    expect(handle({ server: { HTTP_USER_AGENT: "Mozilla/5.0" } }).status).toBe(204);
    expect(kept()).toEqual([{ date: "2027-01-15", q: "what is your process?", a: "process" }]);
    const file = readFileSync(month(), "utf8");
    expect(file).not.toContain(ADDRESS);
    expect(file).not.toContain("Mozilla");
    expect(file).not.toMatch(/08:00|T\d\d:/);
  });

  it("keeps one file a month, line after line", () => {
    handle();
    handle({ post: { q: "voy", a: "go:/work/voy/" } });
    handle({ now: NOW + 40 * 24 * 3600, post: { q: "cv", a: "cmd:cv" } });
    expect(kept().map((l) => l.q)).toEqual(["what is your process?", "voy"]);
    expect(readFileSync(join(store, "2027-02.jsonl"), "utf8")).toContain('"q":"cv"');
  });

  it("takes out email addresses, phone numbers and links itself, whatever the page sent", () => {
    handle({ post: { q: "I'm at ada@lovelace.invalid,\ncall +44 20 7946 0000 or see https://example.org/x", a: "none" } });
    expect(kept()[0].q).toBe("I'm at [email], call [number] or see [link]");
  });

  it("answers only a POST from the site's own pages", () => {
    const get = handle({ server: { REQUEST_METHOD: "GET" } });
    expect(get.status).toBe(405);
    expect(get.headers).toContain("Allow: POST");
    expect(handle({ server: { HTTP_ORIGIN: "https://elsewhere.example" } }).status).toBe(403);
    expect(handle({ server: { HTTP_ORIGIN: undefined } }).status).toBe(403);
    expect(kept()).toEqual([]);
  });

  it("refuses what the terminal never sends: no question, an answer it has no name for, or too much text", () => {
    for (const post of [{ a: "process" }, { q: "hi" }, { q: "hi", a: "<script>" }, { q: "hi", a: "go:https://elsewhere.example/" }, { q: "x".repeat(2001), a: "none" }])
      expect(handle({ post: post as Record<string, string> }).status, JSON.stringify(post).slice(0, 60)).toBe(400);
    expect(kept()).toEqual([]);
  });

  it("keeps nothing for a question that is only spaces", () => {
    expect(handle({ post: { q: " \n ", a: "none" } }).status).toBe(204);
    expect(existsSync(month())).toBe(false);
  });

  it("stops keeping at 2 MB a month, and at 120 questions an hour from one address, without saying so", () => {
    handle();
    writeFileSync(month(), "x".repeat(2 * 1024 * 1024));
    expect(handle().status).toBe(204);
    expect(statSync(month()).size).toBe(2 * 1024 * 1024);
    rmSync(month());
    const hash = createHash("sha256").update(`tasos-portfolio:asked:${ADDRESS}`).digest("hex");
    writeFileSync(join(counts, `asked-${hash}.json`), JSON.stringify(Array.from({ length: 120 }, (_, i) => NOW - i)));
    expect(handle().status).toBe(204);
    expect(existsSync(month())).toBe(false);
    expect(handle({ server: { REMOTE_ADDR: "198.51.100.2" } }).status).toBe(204);
    expect(kept()).toHaveLength(1);
  });
});

describe("the question log on the server", () => {
  it("is never served: neither the log nor the handler's own file answers the web", () => {
    const rules = readFileSync("public/api/.htaccess", "utf8");
    const denied = (files: string) => new RegExp(`<FilesMatch "${files.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}">\\s*Require all denied\\s*</FilesMatch>`).test(rules);
    expect(denied("^(contact|asked|weather)-.+\\.php$")).toBe(true);
    expect(denied("\\.jsonl$")).toBe(true);
  });

  it("is never removed by the deploy, whose mirror removes whatever the build doesn't hold", () => {
    // On the mirror command itself, across its continued lines.
    expect(readFileSync("scripts/deploy.sh", "utf8")).toMatch(/mirror --reverse --delete(?:[^\n]*\\\n)+?[^\n]*--exclude-glob api\/asked\//);
  });
});
