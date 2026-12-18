import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// London's weather for the terminal (public/api/weather-lib.php), run through the PHP command line as the other
// handlers' tests run theirs, with Open-Meteo's answer handed in: nothing here goes out. Skipped where PHP isn't
// installed; the deploy runs these tests on a machine that has it.
const hasPhp = (() => {
  try {
    execFileSync("php", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

const NOW = 1_800_000_000; // 2027-01-15, 08:00 UTC
const sky = (temperature_2m: unknown, weather_code: unknown, is_day: unknown) =>
  JSON.stringify({ latitude: 51.5, current: { time: "2027-01-15T08:00", interval: 900, temperature_2m, weather_code, is_day } });
const RAIN = sky(7.6, 61, 1);

let root: string;
let cache: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "weather-"));
  cache = join(root, "weather.json");
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

type Answer = { result: { status: number; headers: string[]; body: string }; fetched: string[] };
function handle(over: { server?: Record<string, string>; answer?: string | null; now?: number } = {}): Answer {
  const input = { server: { REQUEST_METHOD: "GET", ...over.server }, answer: over.answer === undefined ? RAIN : over.answer, cache, now: over.now ?? NOW };
  return JSON.parse(execFileSync("php", ["tests/php/weather.php"], { input: JSON.stringify(input) }).toString());
}

describe.skipIf(!hasPhp)("London's weather, from the site's own handler", () => {
  it("asks Open-Meteo for London's weather now, and answers with the temperature, the sky and whether it's day", () => {
    const { result, fetched } = handle();
    expect(fetched).toHaveLength(1);
    const url = new URL(fetched[0]);
    expect(url.origin + url.pathname).toBe("https://api.open-meteo.com/v1/forecast");
    expect([url.searchParams.get("latitude"), url.searchParams.get("longitude")]).toEqual(["51.5072", "-0.1276"]);
    expect(url.searchParams.get("current")).toBe("temperature_2m,weather_code,is_day");
    expect(result.status).toBe(200);
    expect(JSON.parse(result.body)).toEqual({ t: 8, code: 61, day: true });
    expect(result.headers).toContain("Content-Type: application/json; charset=utf-8");
    expect(result.headers).toContain("Cache-Control: public, max-age=600");
  });

  it("asks at most once in twenty minutes, whoever asks: the reading is kept on the server", () => {
    handle();
    const soon = handle({ answer: sky(9.2, 3, 1), now: NOW + 19 * 60 });
    expect(soon.fetched).toEqual([]);
    expect(JSON.parse(soon.result.body)).toEqual({ t: 8, code: 61, day: true });
    const later = handle({ answer: sky(9.2, 3, 1), now: NOW + 21 * 60 });
    expect(later.fetched).toHaveLength(1);
    expect(JSON.parse(later.result.body)).toEqual({ t: 9, code: 3, day: true });
  });

  it("keeps answering with the last reading for up to six hours while Open-Meteo can't be reached, then says so", () => {
    handle();
    const down = handle({ answer: null, now: NOW + 3 * 3600 });
    expect(down.result.status).toBe(200);
    expect(JSON.parse(down.result.body)).toEqual({ t: 8, code: 61, day: true });
    const gone = handle({ answer: null, now: NOW + 7 * 3600 });
    expect(gone.result.status).toBe(503);
    expect(gone.result.body).toBe("");
  });

  it("after Open-Meteo fails, waits five minutes before asking again, so a server that can't reach it isn't held up", () => {
    expect(handle({ answer: null }).fetched).toHaveLength(1);
    const soon = handle({ now: NOW + 4 * 60 });
    expect(soon.fetched).toEqual([]);
    expect(soon.result.status).toBe(503);
    const later = handle({ now: NOW + 6 * 60 });
    expect(later.fetched).toHaveLength(1);
    expect(later.result.status).toBe(200);
    // Once it answers again, a failure is forgotten: the next reading is asked for in twenty minutes, as ever.
    expect(handle({ now: NOW + 27 * 60 }).fetched).toHaveLength(1);
  });

  it("answers 503 and keeps nothing when Open-Meteo's answer isn't a reading", () => {
    for (const answer of [null, "", "<html>busy</html>", "{}", sky(99, 61, 1), sky(7, "rain", 1), sky(7, 61, "yes"), sky(7, 120, 1), sky(null, 61, 1)]) {
      rmSync(`${cache}.failed`, { force: true });
      const { result } = handle({ answer });
      expect(result.status, String(answer)).toBe(503);
      expect(result.headers).toContain("Cache-Control: no-store");
      expect(existsSync(cache), String(answer)).toBe(false);
    }
  });

  it("asks again when what it kept can't be read", () => {
    for (const kept of ["not json", JSON.stringify({ at: NOW, reading: { t: "warm", code: 61, day: true } })]) {
      writeFileSync(cache, kept);
      const { result, fetched } = handle();
      expect(fetched).toHaveLength(1);
      expect(result.status).toBe(200);
      expect(JSON.parse(readFileSync(cache, "utf8")).reading).toEqual({ t: 8, code: 61, day: true });
    }
  });

  it("reads the cold right: below zero, and no minus zero", () => {
    expect(JSON.parse(handle({ answer: sky(-2.6, 71, 0) }).result.body)).toEqual({ t: -3, code: 71, day: false });
    rmSync(cache);
    expect(JSON.parse(handle({ answer: sky(-0.2, 3, 0) }).result.body)).toEqual({ t: 0, code: 3, day: false });
  });

  it("answers a GET (or HEAD) only", () => {
    const { result, fetched } = handle({ server: { REQUEST_METHOD: "POST" } });
    expect(result.status).toBe(405);
    expect(result.headers).toContain("Allow: GET, HEAD");
    expect(fetched).toEqual([]);
    expect(handle({ server: { REQUEST_METHOD: "HEAD" } }).result.status).toBe(200);
  });

  it("never passes on anything of the visitor's: the address it asks is always the same", () => {
    const { fetched } = handle({ server: { HTTP_USER_AGENT: "Mozilla/5.0 (Visitor)", REMOTE_ADDR: "203.0.113.7", QUERY_STRING: "latitude=1" } });
    expect(fetched[0]).not.toMatch(/Visitor|203\.0\.113\.7|latitude=1&|latitude=1$/);
  });
});

describe("the weather handler on the server", () => {
  it("is weather.php alone: its library doesn't answer the web", () => {
    const rules = readFileSync("public/api/.htaccess", "utf8");
    expect(rules).toMatch(/<FilesMatch "\^\(contact\|asked\|weather\)-\.\+\\\.php\$">\s*Require all denied\s*<\/FilesMatch>/);
  });
});

describe("the site's PHP", () => {
  // Every server file is written for PHP 7.0 and later, as the contact handler and the question log are.
  it("keeps to PHP 7.0's syntax: no nullable types", () => {
    for (const file of readdirSync("public/api").filter((f) => f.endsWith(".php")))
      expect(readFileSync(join("public/api", file), "utf8"), file).not.toMatch(/[(,:]\s*\?(?:string|array|int|float|bool|callable|iterable|object|self)\b/);
  });
});
