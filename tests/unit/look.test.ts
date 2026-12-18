import { describe, expect, it } from "vitest";
import { MATCH_KEY, MATCH_SCRIPT } from "@/lib/terminal-match";
import { tokens, tokensToCss, windowIsDark } from "@/tokens/tokens";

/** Runs a head script with what the visitor stored ("blocked" when the browser refuses storage); returns the
 * attributes it set on <html>. */
function run(script: string, stored: Record<string, string> | "blocked") {
  const attributes = new Map<string, string>();
  const localStorage = {
    getItem(key: string) {
      if (stored === "blocked") throw new Error("storage blocked");
      return stored[key] ?? null;
    },
  };
  const document = { documentElement: { setAttribute: (k: string, v: string) => attributes.set(k, v) } };
  new Function("document", "localStorage", script)(document, localStorage);
  return Object.fromEntries(attributes);
}

describe("the terminal agreeing with the site, before the first paint", () => {
  it("lets the terminal agree only for a visitor who filled the circle", () => {
    expect(run(MATCH_SCRIPT, { [MATCH_KEY]: "matches" })).toEqual({ "data-terminal": "matches" });
    expect(run(MATCH_SCRIPT, {})).toEqual({});
    expect(run(MATCH_SCRIPT, { [MATCH_KEY]: "opposite" })).toEqual({});
    // A turn stored by the window's old moon, and the one colour the circle used to give the whole site, are ignored.
    expect(run(MATCH_SCRIPT, { [MATCH_KEY]: "turned", colours: "one" })).toEqual({});
    expect(run(MATCH_SCRIPT, "blocked")).toEqual({});
  });
});

describe("the terminal window's light or dark", () => {
  it("is the page's opposite while the circle is half, and agrees with it once the circle is full", () => {
    // [the page dark, the terminal agreeing, the window dark]
    const table: [boolean, boolean, boolean][] = [
      [false, false, true],
      [true, false, false],
      [false, true, false],
      [true, true, true],
    ];
    for (const [dark, matches, windowDark] of table) {
      expect(windowIsDark({ dark, matches }), JSON.stringify({ dark, matches })).toBe(windowDark);
    }
  });
});

describe("the CSS for the dark surfaces and the window", () => {
  const css = tokensToCss(tokens);

  it("keeps the dark surfaces dark in both modes, whatever the terminal wears: the editor's ground and light letters", () => {
    const rule = css.match(/:root \.on-dark\{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toContain("background-color:var(--color-editor);");
    expect(rule).toContain("--color-ink:var(--color-editor-text);");
    // The one colour the circle used to give the whole site is gone: the circle answers for the terminal alone.
    expect(css).not.toContain("data-colours");
    const agreeing = [...css.matchAll(/([^{}]*data-terminal[^{}]*)\{/g)].flatMap((m) => m[1].split(","));
    expect(agreeing.length).toBeGreaterThan(0);
    for (const sel of agreeing) expect(sel.trim().endsWith(" .flip"), sel).toBe(true);
  });

  it("gives the window its white face exactly where it should be light, for every mix of the moon and the circle", () => {
    const white = [...css.matchAll(/([^{}]+)\{--flip-bg:#ffffff;/g)].map((m) => m[1]);
    expect(white).toHaveLength(1);
    const selectors = white[0].split(",").map((s) => s.trim());
    // ":not([x])" holds the text "[x]" too, so it is asked first.
    const holds = (sel: string, attr: string, value: string) =>
      sel.includes(`:not([data-${attr}="${value}"])`) ? false : sel.includes(`[data-${attr}="${value}"]`) ? true : null;
    const light = selectors.map((sel) => {
      expect(sel.endsWith(" .flip"), sel).toBe(true);
      return { dark: holds(sel, "theme", "dark"), matches: holds(sel, "terminal", "matches") };
    });
    for (const dark of [false, true])
      for (const matches of [false, true]) {
        const listed = light.some((l) => l.dark === dark && l.matches === matches);
        expect(listed, JSON.stringify({ dark, matches })).toBe(!windowIsDark({ dark, matches }));
      }
    // Everywhere else the window keeps its dark face, the default.
    expect(css).toMatch(/\}\.flip\{--flip-bg:#1e1e1e;/);
  });
});
