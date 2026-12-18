import { describe, expect, it } from "vitest";
import { CARDS_FROM, startView, VIEW_KEYS, VIEW_SCRIPT, WORK_PAGE, type WorkPage } from "@/lib/work-view";
import { tokens } from "@/tokens/tokens";

/** What the visit stored, page by page, as the browser keeps it ("blocked" when the browser refuses storage). */
type Stored = Partial<Record<WorkPage, string>> | "blocked";

/**
 * Runs the head script as the page at `path`, of the given width, would, with what the visitor stored, and returns
 * that page: its view, and ways to resize it, to store a choice later, or to move to another page of the site.
 */
function page(path: string, width: number, stored: Stored = {}, remembered: string | null = null) {
  const attributes = new Map<string, string>();
  const listeners: (() => void)[] = [];
  const media = { matches: false, addEventListener: (_: string, f: () => void) => listeners.push(f) };
  let query = "";
  const storage = {
    stored,
    getItem(key: string) {
      if (this.stored === "blocked") throw new Error("storage blocked");
      const page = (Object.keys(VIEW_KEYS) as WorkPage[]).find((p) => VIEW_KEYS[p] === key);
      return page ? (this.stored[page] ?? null) : null;
    },
  };
  const matchMedia = (q: string) => {
    query = q;
    media.matches = width >= Number(q.match(/min-width:(\d+)px/)?.[1]);
    return media;
  };
  // What an earlier visit kept for good: the view must not read it (see "starts every visit").
  const localStorage = { getItem: (key: string) => (Object.values(VIEW_KEYS).includes(key) ? remembered : null) };
  const document = { documentElement: { setAttribute: (k: string, v: string) => attributes.set(k, v) } };
  const location = { pathname: path };
  new Function("document", "sessionStorage", "localStorage", "matchMedia", "location", VIEW_SCRIPT)(document, storage, localStorage, matchMedia, location);
  return {
    query: () => query,
    view: () => attributes.get("data-work-view"),
    resize(to: number) {
      media.matches = to >= CARDS_FROM;
      for (const f of listeners) f();
    },
    store(value: Stored) {
      storage.stored = value;
    },
    /** A move inside the site: the script stays loaded, and what it does next goes by the page now open. */
    go(to: string) {
      location.pathname = to;
    },
  };
}

describe("the work's view, before the first paint", () => {
  it("opens the work page on the cards from the tablet breakpoint up, and on the list on a phone, to a visitor who never chose", () => {
    expect(WORK_PAGE).toBe("/work/");
    expect(CARDS_FROM).toBe(tokens.breakpoint.md + 1);
    expect(page("/work/", 1440).query()).toBe(`(min-width:${CARDS_FROM}px)`);
    expect(page("/work/", 1440).view()).toBe("cards");
    expect(page("/work/", CARDS_FROM).view()).toBe("cards");
    expect(page("/work/", CARDS_FROM - 1).view()).toBe("list");
    expect(page("/work/", 375).view()).toBe("list");
    // The page's own file, as the host serves it too.
    expect(page("/work/index.html", 1440).view()).toBe("cards");
  });

  it("opens the home page's work on the list, on any screen, to a visitor who never chose (the owner's call)", () => {
    for (const width of [375, CARDS_FROM, 1440, 1920]) expect(page("/", width).view(), `${width}px`).toBe("list");
    expect(page("/index.html", 1440).view()).toBe("list");
  });

  it("starts every visit afresh: a choice kept by an earlier visit is not read, so a computer opens the work page on the cards", () => {
    expect(page("/work/", 1440, {}, "list").view()).toBe("cards");
    expect(page("/", 1440, {}, "cards").view()).toBe("list");
  });

  it("keeps the visitor's own choice for the visit, page by page, whatever the screen", () => {
    expect(page("/work/", 1440, { work: "list" }).view()).toBe("list");
    expect(page("/work/", 375, { work: "cards" }).view()).toBe("cards");
    expect(page("/", 1440, { home: "cards" }).view()).toBe("cards");
    expect(page("/", 375, { home: "cards" }).view()).toBe("cards");
    // A choice made on one page leaves the other as it opens: the home page on the list, the work page on the cards.
    expect(page("/", 1440, { work: "cards" }).view()).toBe("list");
    expect(page("/work/", 1440, { home: "list" }).view()).toBe("cards");
  });

  it("on the work page, follows the screen across the breakpoint until the visitor chooses, then keeps to their choice", () => {
    const p = page("/work/", 1440);
    p.resize(375);
    expect(p.view()).toBe("list");
    p.resize(1280);
    expect(p.view()).toBe("cards");
    p.store({ work: "list" });
    p.resize(1920);
    expect(p.view()).toBe("list");
  });

  it("keeps the home page on the list as the window changes, and goes by the page the visitor has moved to", () => {
    const p = page("/", 1440);
    p.resize(1920);
    expect(p.view()).toBe("list");
    p.go("/work/");
    p.resize(1280);
    expect(p.view()).toBe("cards");
  });

  it("goes by the page and the screen when storage is blocked, and ignores anything else stored", () => {
    expect(page("/work/", 1440, "blocked").view()).toBe("cards");
    expect(page("/work/", 375, "blocked").view()).toBe("list");
    expect(page("/", 1440, "blocked").view()).toBe("list");
    expect(page("/work/", 375, { work: "grid" }).view()).toBe("list");
    expect(page("/work/", 1440, { work: "grid" }).view()).toBe("cards");
  });

  it("keeps each page's choice under its own key, the home page's where it always was", () => {
    expect(VIEW_KEYS).toEqual({ home: "work-view-choice", work: "work-view-choice:work" });
  });

  it("agrees with the view the page sets as it comes in without a reload (startView), for every page and screen", () => {
    for (const [path, at] of [["/", "home"], ["/work/", "work"]] as const)
      for (const width of [375, CARDS_FROM - 1, CARDS_FROM, 1440]) expect(page(path, width).view(), `${path} at ${width}px`).toBe(startView(at, width >= CARDS_FROM));
  });
});
