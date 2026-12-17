import { describe, expect, it } from "vitest";
import { COLOURS_KEY, COLOURS_SCRIPT } from "@/lib/colours";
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

describe("one colour, before the first paint", () => {
  it("sets the site in one colour only for a visitor who chose it", () => {
    expect(run(COLOURS_SCRIPT, { [COLOURS_KEY]: "one" })).toEqual({ "data-colours": "one" });
    expect(run(COLOURS_SCRIPT, {})).toEqual({});
    expect(run(COLOURS_SCRIPT, { [COLOURS_KEY]: "two" })).toEqual({});
    expect(run(COLOURS_SCRIPT, "blocked")).toEqual({});
  });
});

describe("the terminal window's light or dark", () => {
  it("is the page's opposite in two tones and the page's own in one colour", () => {
    // [the page dark, one colour, the window dark]
    const table: [boolean, boolean, boolean][] = [
      [false, false, true],
      [true, false, false],
      [false, true, false],
      [true, true, true],
    ];
    for (const [dark, one, windowDark] of table) {
      expect(windowIsDark({ dark, one }), JSON.stringify({ dark, one })).toBe(windowDark);
    }
  });
});

describe("the CSS for one colour and the window", () => {
  const css = tokensToCss(tokens);

  it("keeps the dark surfaces to two tones: in one colour they take the page's own colours and ground", () => {
    const rule = css.match(/:root:not\(\[data-colours="one"\]\) \.on-dark\{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toContain("background-color:var(--color-editor);");
    expect(rule).toContain("--color-ink:var(--color-editor-text);");
    // No .on-dark rule that holds in one colour too.
    expect(css).not.toMatch(/(^|\})\.on-dark\{/);
  });

  it("gives the window its white face exactly where it should be light, for every mix of the two switches", () => {
    const white = [...css.matchAll(/([^{}]+)\{--flip-bg:#ffffff;/g)].map((m) => m[1]);
    expect(white).toHaveLength(1);
    const selectors = white[0].split(",").map((s) => s.trim());
    // ":not([x])" holds the text "[x]" too, so it is asked first.
    const holds = (sel: string, attr: string, value: string) =>
      sel.includes(`:not([data-${attr}="${value}"])`) ? false : sel.includes(`[data-${attr}="${value}"]`) ? true : null;
    const light = selectors.map((sel) => {
      expect(sel.endsWith(" .flip"), sel).toBe(true);
      return { dark: holds(sel, "theme", "dark"), one: holds(sel, "colours", "one") };
    });
    for (const dark of [false, true])
      for (const one of [false, true]) {
        const listed = light.some((l) => l.dark === dark && l.one === one);
        expect(listed, JSON.stringify({ dark, one })).toBe(!windowIsDark({ dark, one }));
      }
    // The window answers to no switch of its own.
    expect(css).not.toContain("data-terminal");
    // Everywhere else the window keeps its dark face, the default.
    expect(css).toMatch(/\}\.flip\{--flip-bg:#1e1e1e;/);
  });
});
