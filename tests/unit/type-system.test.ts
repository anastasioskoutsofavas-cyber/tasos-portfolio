import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import cv from "@/content/cv.json";
import { roleTypes, roleWork } from "@/content/cv-work";
import { projects } from "@/content/projects";
import { workList } from "@/content/work-list";

/** Every stylesheet under a folder. */
function sheets(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sheets(path) : path.endsWith(".css") ? [path] : [];
  });
}

// The hero sets its zoomed lines and the window's own type; the drawings draw their boards at their own sizes.
const OWN_SIZES = ["src/components/hero/", "src/components/drawings/"];
// Only the sizes the tokens still write: the body and its double, the hero's, the window's and the title bar's.
const TOKEN = /var\(--(type-(body|display|hero)-(size|line)|win-(size|line|font|title-font)|term-title-(size|line))\)/;

describe("the type system", () => {
  it("takes every size from the type tokens: outside the hero and the drawings, no stylesheet names a size of its own", () => {
    const own: string[] = [];
    for (const file of sheets("src")) {
      if (OWN_SIZES.some((dir) => file.startsWith(dir))) continue;
      const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      for (const m of css.matchAll(/(?:^|[;{\s])(font-size|line-height|font)\s*:\s*([^;}]+)/g)) {
        const value = m[2].trim();
        if (value === "inherit" || TOKEN.test(value)) continue;
        own.push(`${file}: ${m[1]}: ${value}`);
      }
    }
    expect(own).toEqual([]);
  });

  it("names no size the tokens no longer write, in any stylesheet or component", () => {
    const files = [...sheets("src"), ...sheets("src").map((f) => f)].concat(
      readdirSync("src", { recursive: true }).map(String).filter((f) => f.endsWith(".tsx") || f.endsWith(".ts")).map((f) => join("src", f)),
    );
    const stale = files.filter((f) => /--type-(ui|small|tag)-/.test(readFileSync(f, "utf8")));
    expect(stale).toEqual([]);
  });
});

describe("the CV's colour code", () => {
  it("gives every role the projects it made, so it wears their types and colours as the home's list does", () => {
    const keys = new Set(workList().map((w) => w.key));
    expect(Object.keys(roleWork).sort()).toEqual(cv.experience.map((r) => r.id).sort());
    for (const role of cv.experience) {
      for (const key of roleWork[role.id]) expect(keys.has(key), `${role.id}: ${key}`).toBe(true);
      expect(roleTypes(role.id).length, role.id).toBeGreaterThan(0);
    }
    expect(roleTypes("voy")).toEqual(["ai-pipeline", "product", "design-system", "website"]);
    expect(roleTypes("samothraki")).toEqual(["product"]);
    expect(roleTypes("heliosx")).toEqual(["website"]);
    expect(roleTypes("playfields")).toEqual(["website", "branding"]);
  });

  it("gives the studio its work on outboxed.net, all but what Playfields commissioned, which is the Playfields role's", () => {
    // Checked at the owner's ask: Outboxed wore only its own site's colour, though outboxed.net is the studio's work.
    const studio = projects.filter((p) => p.outboxed && p.commissionedBy !== "Playfields").map((p) => p.slug);
    expect(studio.length).toBeGreaterThan(20);
    expect(roleWork.outboxed).toEqual(["outboxed", ...studio]);
    for (const p of projects.filter((q) => q.commissionedBy === "Playfields")) expect(roleWork.playfields).toContain(p.slug);
    expect(roleTypes("outboxed")).toEqual(["website", "product", "branding"]);
  });
});
