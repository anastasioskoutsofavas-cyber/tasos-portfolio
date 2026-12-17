import { describe, expect, it } from "vitest";
import { londonTime, pageName } from "@/lib/window-title";
import { workList } from "@/content/work-list";

describe("the Terminal window's title", () => {
  it("names the page you are on, as a breadcrumb: the headline at home, the page's own name elsewhere", () => {
    expect(pageName("/")).toBe("AI-first Design Engineer");
    expect(pageName("")).toBe("AI-first Design Engineer");
    expect(pageName("/cv/")).toBe("CV");
    expect(pageName("/cv")).toBe("CV");
    expect(pageName("/design-system/")).toBe("Design system");
    expect(pageName("/word-ascii/")).toBe("Word-ASCII");
  });

  it("names a work page as the list names it, so the crumb is the link you followed", () => {
    const here = workList().filter((item) => item.href?.startsWith("/work/"));
    expect(here.length).toBeGreaterThan(0);
    for (const item of here) expect(pageName(item.href!)).toBe(item.name);
    expect(pageName("/work/eucalyptus/")).toBe("Eucalyptus Design System");
    expect(pageName("/work/voy")).toBe("AI Code Components");
  });

  it("says Not found anywhere else, the same on the server as in the browser", () => {
    for (const path of ["/_not-found", "/404", "/nope/", "/work/nope/", "/cv/nope/"]) expect(pageName(path)).toBe("Not found");
  });

  it("tells London's time on a 24-hour clock, in winter and in summer", () => {
    expect(londonTime(new Date("2026-12-17T16:48:00Z"))).toBe("16:48");
    expect(londonTime(new Date("2026-07-01T15:05:00Z"))).toBe("16:05");
    expect(londonTime(new Date("2026-07-01T23:30:00Z"))).toBe("00:30");
    expect(londonTime(new Date("2026-03-29T00:59:00Z"))).toBe("00:59");
    expect(londonTime(new Date("2026-03-29T01:00:00Z"))).toBe("02:00");
  });
});
