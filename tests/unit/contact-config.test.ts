import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Every test here starts PHP itself, which on a busy machine can take longer than vitest's 5 seconds:
// the time a test may take, never what it checks.
vi.setConfig({ testTimeout: 30_000 });

// scripts/write-contact-config.mjs: the deploy's step that turns CONTACT_TO in .env into the handler's settings,
// written into the upload after the build has checked it for addresses, so the address never reaches the repo or a page.
let dir: string;
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), "contact-config-"))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const run = (env: Record<string, string>, ...args: string[]) => {
  const out = join(dir, "contact-config.php");
  // Only PATH and the given settings: nothing from this machine's own environment leaks into the test.
  const only = { PATH: process.env.PATH!, ...env } as unknown as NodeJS.ProcessEnv;
  const r = spawnSync("node", ["scripts/write-contact-config.mjs", out, ...args], { env: only });
  return { code: r.status, said: r.stdout.toString() + r.stderr.toString(), out };
};
const hasPhp = spawnSync("php", ["-v"]).status === 0;

describe("the contact settings the deploy writes", () => {
  it("writes the recipient into settings the handler reads, and never prints it", () => {
    const r = run({ CONTACT_TO: "owner@outboxed.invalid" }, "--required");
    expect(r.code).toBe(0);
    expect(r.said).not.toContain("owner@outboxed.invalid");
    expect(readFileSync(r.out, "utf8")).toBe("<?php return ['to' => 'owner@outboxed.invalid'];\n");
    if (hasPhp) expect(execFileSync("php", ["-r", `echo json_encode(require '${r.out}');`]).toString()).toBe('{"to":"owner@outboxed.invalid"}');
  });

  it("adds a sender when .env names one", () => {
    const r = run({ CONTACT_TO: "owner@outboxed.invalid", CONTACT_FROM: "site@outboxed.invalid" }, "--required");
    expect(readFileSync(r.out, "utf8")).toBe("<?php return ['to' => 'owner@outboxed.invalid', 'from' => 'site@outboxed.invalid'];\n");
  });

  it("stops the live upload when .env has no recipient, saying the line to add; a rehearsal only warns", () => {
    const live = run({}, "--required");
    expect(live.code).toBe(1);
    expect(live.said).toContain("CONTACT_TO=");
    expect(existsSync(live.out)).toBe(false);
    const dry = run({});
    expect(dry.code).toBe(0);
    expect(dry.said).toContain("CONTACT_TO=");
    expect(existsSync(dry.out)).toBe(false);
  });

  it("refuses anything that isn't one plain address", () => {
    for (const to of ["owner", "owner@outboxed.invalid'];", "owner@outboxed.invalid\nx", "a b@outboxed.invalid", "owner@outboxed.invalid, other@outboxed.invalid"]) {
      const r = run({ CONTACT_TO: to }, "--required");
      expect(r.code, to).toBe(1);
      expect(existsSync(r.out)).toBe(false);
    }
  });
});

describe("the deploy", () => {
  const deploy = readFileSync("scripts/deploy.sh", "utf8");
  const at = (text: string) => deploy.indexOf(text);

  it("writes the contact settings after the build's check and the tests, just before the upload", () => {
    const write = at("node scripts/write-contact-config.mjs out/api/contact-config.php");
    expect(write).toBeGreaterThan(at("npx playwright test"));
    expect(write).toBeGreaterThan(at('DRY="--dry-run"'));
    expect(write).toBeLessThan(at("mirror --reverse"));
  });

  it("needs them for a live upload, and only warns in a dry run", () => {
    expect(deploy).toMatch(/if \[ -n "\$DRY" \]; then\n\s+node scripts\/write-contact-config\.mjs out\/api\/contact-config\.php\n\s*else\n\s+node scripts\/write-contact-config\.mjs out\/api\/contact-config\.php --required\n\s*fi/);
  });
});
