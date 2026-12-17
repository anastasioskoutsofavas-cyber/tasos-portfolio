import { describe, expect, it } from "vitest";
import { CARDS_FROM, VIEW_KEY, VIEW_SCRIPT } from "@/lib/work-view";
import { tokens } from "@/tokens/tokens";

/**
 * Runs the head script as a page of the given width would, with what the visitor stored ("blocked" when the browser
 * refuses storage), and returns that page: its view, and ways to resize it or to store a choice later.
 */
function page(width: number, stored: string | null, remembered: string | null = null) {
  const attributes = new Map<string, string>();
  const listeners: (() => void)[] = [];
  const media = { matches: false, addEventListener: (_: string, f: () => void) => listeners.push(f) };
  let query = "";
  const storage = {
    value: stored,
    getItem(key: string) {
      if (this.value === "blocked") throw new Error("storage blocked");
      return key === VIEW_KEY ? this.value : null;
    },
  };
  const matchMedia = (q: string) => {
    query = q;
    media.matches = width >= Number(q.match(/min-width:(\d+)px/)?.[1]);
    return media;
  };
  // What an earlier visit kept for good: the view must not read it (see "starts every visit").
  const localStorage = { getItem: (key: string) => (key === VIEW_KEY ? remembered : null) };
  const document = { documentElement: { setAttribute: (k: string, v: string) => attributes.set(k, v) } };
  new Function("document", "sessionStorage", "localStorage", "matchMedia", VIEW_SCRIPT)(document, storage, localStorage, matchMedia);
  return {
    query: () => query,
    view: () => attributes.get("data-work-view"),
    resize(to: number) {
      media.matches = to >= CARDS_FROM;
      for (const f of listeners) f();
    },
    store(value: string | null) {
      storage.value = value;
    },
  };
}

describe("the work's view, before the first paint", () => {
  it("shows the cards from the tablet breakpoint up, and the list on a phone, to a visitor who never chose", () => {
    expect(CARDS_FROM).toBe(tokens.breakpoint.md + 1);
    expect(page(1440, null).query()).toBe(`(min-width:${CARDS_FROM}px)`);
    expect(page(1440, null).view()).toBe("cards");
    expect(page(CARDS_FROM, null).view()).toBe("cards");
    expect(page(CARDS_FROM - 1, null).view()).toBe("list");
    expect(page(375, null).view()).toBe("list");
  });

  it("starts every visit afresh: a choice kept by an earlier visit is not read, so a computer opens on the cards", () => {
    expect(page(1440, null, "list").view()).toBe("cards");
    expect(page(375, null, "cards").view()).toBe("list");
  });

  it("keeps the visitor's own choice for the visit, whatever the screen", () => {
    expect(page(1440, "list").view()).toBe("list");
    expect(page(375, "cards").view()).toBe("cards");
  });

  it("follows the screen across the breakpoint until the visitor chooses, then keeps to their choice", () => {
    const p = page(1440, null);
    p.resize(375);
    expect(p.view()).toBe("list");
    p.resize(1280);
    expect(p.view()).toBe("cards");
    p.store("list");
    p.resize(1920);
    expect(p.view()).toBe("list");
  });

  it("goes by the screen when storage is blocked, and ignores anything else stored", () => {
    expect(page(1440, "blocked").view()).toBe("cards");
    expect(page(375, "blocked").view()).toBe("list");
    expect(page(375, "grid").view()).toBe("list");
  });
});
