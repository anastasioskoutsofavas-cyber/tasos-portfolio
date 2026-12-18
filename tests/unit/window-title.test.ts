import { describe, expect, it } from "vitest";
import { crumbs, londonTime, nextWelcome, timeAnswer, WELCOME } from "@/lib/window-title";
import { workList } from "@/content/work-list";

/** A visit's storage, as the browser's sessionStorage keeps it. */
function store(start: Record<string, string> = {}) {
  const items = new Map(Object.entries(start));
  return { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => void items.set(k, v), items };
}

describe("the Terminal window's title", () => {
  it("is a breadcrumb after the name: nothing at home, where a welcome takes its place, and the page's own name elsewhere", () => {
    expect(crumbs("/")).toEqual([]);
    expect(crumbs("")).toEqual([]);
    expect(crumbs("/cv/")).toEqual(["CV"]);
    expect(crumbs("/cv")).toEqual(["CV"]);
    expect(crumbs("/design-system/")).toEqual(["Design system"]);
    expect(crumbs("/word-ascii/")).toEqual(["Word-ASCII"]);
    // The work's own page, as the nav names it.
    expect(crumbs("/work/")).toEqual(["Work"]);
    expect(crumbs("/work")).toEqual(["Work"]);
  });

  it("puts a work page under Work, named as the list names it, so the crumb is the link you followed", () => {
    const here = workList().filter((item) => item.href?.startsWith("/work/"));
    expect(here.length).toBeGreaterThan(0);
    for (const item of here) expect(crumbs(item.href!)).toEqual(["Work", item.name]);
    expect(crumbs("/work/eucalyptus/")).toEqual(["Work", "Eucalyptus Design System"]);
    expect(crumbs("/work/voy")).toEqual(["Work", "AI Code Components"]);
  });

  it("says Not found anywhere else, the same on the server as in the browser", () => {
    for (const path of ["/_not-found", "/404", "/nope/", "/work/nope/", "/cv/nope/"]) expect(crumbs(path)).toEqual(["Not found"]);
  });

  it("welcomes each reload of the home page with the next line, in turn, round and round", () => {
    const visit = store();
    // The visit's first welcome is any of them; each reload after it says the next.
    const first = nextWelcome(visit, () => 0.5);
    expect(first).toBe(WELCOME[4]);
    const seen = [first, ...Array.from({ length: WELCOME.length }, () => nextWelcome(visit, () => 0))];
    expect(seen).toEqual([...WELCOME.slice(4), ...WELCOME.slice(0, 4), WELCOME[4]]);
  });

  it("still welcomes when the visit can't be stored or holds something else", () => {
    const broken = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
    expect(nextWelcome(broken, () => 0.99)).toBe(WELCOME[WELCOME.length - 1]);
    expect(nextWelcome(null, () => 0)).toBe(WELCOME[0]);
    for (const odd of ["", "x", "-1", "2.5", "99"]) expect(nextWelcome(store({ "terminal:welcome": odd }), () => 0), odd).toBe(WELCOME[0]);
  });

  it("has welcomes that are short, varied and the site's own: no full stop, none said twice", () => {
    expect(WELCOME.length).toBeGreaterThanOrEqual(6);
    expect(new Set(WELCOME).size).toBe(WELCOME.length);
    for (const w of WELCOME) {
      // Longer, it would be cut at the window's starting width once London's time and sky follow it.
      expect(w.length, w).toBeLessThanOrEqual(15);
      expect(w, w).not.toMatch(/\.$/);
    }
  });

  it("tells London's time on a 24-hour clock, in winter and in summer", () => {
    expect(londonTime(new Date("2026-12-17T16:48:00Z"))).toBe("16:48");
    expect(londonTime(new Date("2026-07-01T15:05:00Z"))).toBe("16:05");
    expect(londonTime(new Date("2026-07-01T23:30:00Z"))).toBe("00:30");
    expect(londonTime(new Date("2026-03-29T00:59:00Z"))).toBe("00:59");
    expect(londonTime(new Date("2026-03-29T01:00:00Z"))).toBe("02:00");
  });

  it("answers the time and the date by the UK's clock, the day as the UK has it", () => {
    expect(timeAnswer(new Date("2026-12-17T16:48:00Z"))).toBe("It’s 16:48 on Thursday 17 December 2026, UK time.");
    // Just past midnight in summer, it's already the next day in the UK.
    expect(timeAnswer(new Date("2026-07-01T23:30:00Z"))).toBe("It’s 00:30 on Thursday 2 July 2026, UK time.");
  });
});
