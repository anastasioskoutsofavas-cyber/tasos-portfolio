import { expect, test } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { VIEW_KEYS, VIEW_SCRIPT, type WorkView } from "../../src/lib/work-view";
import { GREETING_SCRIPT } from "../../src/lib/greeting";
import { MATCH_SCRIPT } from "../../src/lib/terminal-match";
import { THEME_SCRIPT } from "../../src/lib/theme";
import { SUGGESTIONS } from "../../src/content/suggestions";
import cv from "../../src/content/cv.json";
import cvPdfMade from "../../src/content/cv-pdf.json";
import { cvWords, fingerprint } from "../../scripts/cv-pdf-lib.mjs";
import { caseStudies } from "../../src/content/case-studies";
import { projects } from "../../src/content/projects";
import { workList } from "../../src/content/work-list";
import { site } from "../../src/content/site";
import { tokens } from "../../src/tokens/tokens";
import { designSystem } from "../../src/content/design-system";

/** The home page's welcomes, said in turn after the name in the window's title, one a load. */
const WELCOME: readonly string[] = tokens.terminal.window.title.welcome;
const welcomes = `(${WELCOME.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`;

/** Opens the work, on the home page and on the work page, as a visitor who chose this view on both, whatever the window's width. */
const choose = (page: import("@playwright/test").Page, view: WorkView) =>
  page.addInitScript(([keys, v]) => keys.forEach((k) => sessionStorage.setItem(k, v)), [Object.values(VIEW_KEYS), view] as const);

const pages = ["/", "/work/", "/work/voy/", "/work/booking-engine/", "/work/samothraki/", "/work/eucalyptus/", "/work/trainline/", "/work/zebra/", "/work/alexandroupolis/", "/work/tasos-portfolio/", "/design-system/", "/cv/", "/word-ascii/", "/work/voy-webflow/", "/work/euroglass/", "/work/fundmap/"];

test.describe("every page", () => {
  for (const path of pages) {
    test(`${path} has no serious accessibility problems`, async ({ page }) => {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });

    test(`${path} fits a 375px phone without sideways scrolling`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test(`${path}'s title keeps its lines apart when it wraps on a 320px phone`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto(path);
      const title = page.locator("main h1");
      if (!(await title.count())) return;
      const [size, line] = await title.evaluate((h) => [parseFloat(getComputedStyle(h).fontSize), parseFloat(getComputedStyle(h).lineHeight)]);
      expect(line / size, `${size}px type on ${line}px lines`).toBeGreaterThanOrEqual(1.2);
    });

    test(`${path} has one h1, a title and is set in JetBrains Mono`, async ({ page }) => {
      const media: string[] = [];
      page.on("response", (r) => /_next\/static\/media\/.*\.woff2/.test(r.url()) && media.push(r.url()));
      await page.goto(path);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page).toHaveTitle(/Koutsofavas/);
      const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
      expect(family).toMatch(/^"JetBrains Mono"/);
      // Code too: left alone, a browser sets it in its own monospace, a second face beside the one.
      const codes = await page.locator("main code").evaluateAll((els) => [...new Set(els.map((e) => getComputedStyle(e).fontFamily))]);
      for (const face of codes) expect(face, "a code's face").toBe(family);
      await expect.poll(() => page.evaluate(() => document.fonts.check('400 16px "JetBrains Mono"'))).toBe(true);
      expect(media, "no other web font (Inter was served from /_next/static/media)").toEqual([]);
    });

    test(`${path}'s text is all in the JetBrains Mono subset`, async ({ page }) => {
      await page.goto(path);
      const missing = await page.evaluate(() => {
        const ranges: [number, number][] = [];
        for (const sheet of [...document.styleSheets]) {
          for (const rule of [...sheet.cssRules]) {
            if (!(rule instanceof CSSFontFaceRule) || !/JetBrains Mono/.test(rule.style.getPropertyValue("font-family"))) continue;
            for (const part of rule.style.getPropertyValue("unicode-range").split(",")) {
              const [a, b] = part.trim().replace(/^U\+/i, "").split("-");
              ranges.push([parseInt(a, 16), parseInt(b ?? a, 16)]);
            }
          }
        }
        const chars = new Set([...document.body.innerText].filter((c) => !/\s/.test(c)));
        return [...chars].filter((c) => !ranges.some(([lo, hi]) => c.codePointAt(0)! >= lo && c.codePointAt(0)! <= hi));
      });
      expect(missing).toEqual([]);
    });

    test(`${path} preloads only the 400 of JetBrains Mono, the weight of every word`, async ({ page }) => {
      await page.goto(path);
      const preloads = await page.locator('link[rel="preload"][as="font"]').evaluateAll((ls) => ls.map((l) => l.getAttribute("href")));
      expect(preloads).toEqual(["/fonts/jetbrains-mono-latin-400.woff2"]);
    });

    test(`${path} shows no phone number or email address`, async ({ page }) => {
      await page.goto(path);
      const html = await page.content();
      expect(html).not.toMatch(/tel:|mailto:/);
      expect(html).not.toMatch(/(\+44|\b0)\s?7\d{3}\s?\d{3}\s?\d{3}/);
    });
  }
});

test.describe("home", () => {
  test("introduces Tasos as an AI-first Design Engineer", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("AI-first Design Engineer");
  });

  test("has one list of work, with no Selected work section: the eight case studies first, each linking to its page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("region", { name: "Selected work" })).toHaveCount(0);
    const items = page.getByRole("region", { name: "All projects" }).getByRole("listitem");
    const studies = ["voy", "booking-engine", "samothraki", "eucalyptus", "trainline", "zebra", "alexandroupolis", "tasos-portfolio"];
    for (const [i, slug] of studies.entries()) {
      await expect(items.nth(i).getByRole("link")).toHaveAttribute("href", `/work/${slug}/`);
      await expect(items.nth(i).getByRole("link")).not.toHaveAttribute("target", "_blank");
    }
    await expect(items.nth(0)).toContainText("AI Code Components");
    await expect(items.nth(1)).toContainText("Booking engine");
    await expect(items.nth(2)).toContainText("samothraki.com");
    await expect(items.nth(7)).toContainText("tasos.outboxed.net");
    await expect(items.nth(8).getByRole("link")).toHaveAttribute("href", "/work/voy-webflow/");
    await expect(items.nth(8).getByRole("link")).not.toHaveAttribute("target", "_blank");
    await items.nth(0).getByRole("link").click();
    await expect(page).toHaveURL(/\/work\/voy\/$/);
  });

  test("the blue panel starts straight with the list: its title is for screen readers only", async ({ page }) => {
    await page.goto("/");
    const panel = page.getByRole("region", { name: "All projects" });
    const title = panel.getByRole("heading", { name: "All projects" });
    await expect(title).toHaveClass(/visually-hidden/);
    const box = await title.boundingBox();
    expect(box!.height).toBeLessThanOrEqual(1);
    // The first item sits at the panel's top padding, with nothing drawn above it.
    const top = (await panel.boundingBox())!.y;
    const first = (await panel.getByRole("listitem").first().boundingBox())!.y;
    expect(first - top).toBeLessThanOrEqual(128);
  });

  test("Euroglass is set like every other project", async ({ page }) => {
    await page.goto("/");
    const items = page.getByRole("region", { name: "All projects" }).getByRole("listitem");
    const family = (item: ReturnType<typeof items.first>) => item.locator("a, p").first().evaluate((e) => getComputedStyle(e).fontFamily);
    expect(await family(items.filter({ hasText: "Euroglass" }))).toBe(await family(items.first()));
  });

  test("lists all 52 projects plus the 4 case studies that have no project of their own, every one opening its page here", async ({ page }) => {
    await page.goto("/");
    const items = page.getByRole("region", { name: "All projects" }).getByRole("listitem");
    await expect(items).toHaveCount(56);
    const links = items.getByRole("link");
    await expect(links).toHaveCount(56);
    for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""))) expect(href).toMatch(/^\/work\/[a-z0-9-]+\/$/);
    expect(await links.evaluateAll((as) => as.filter((a) => a.hasAttribute("target")).length)).toBe(0);
    await expect(items.filter({ hasText: "The Digitas 2021 review" }).getByRole("link")).toHaveAttribute("href", "/work/digitas-2021/");
    await expect(items.filter({ hasText: "Fundmap" }).getByRole("link")).toHaveAttribute("href", "/work/fundmap/");
    await expect(page.getByRole("region", { name: "All projects" })).not.toContainText("Offline");
    // A project can be more than one type: each is written out in its own colour.
    await expect(items.filter({ hasText: "Noodio.fm" }).locator("[data-type]")).toHaveText(["product", "website", "branding"]);
    // A case study looks like any other project: its name in the same type, its tags under it.
    const name = (i: number) => items.nth(i).locator("a, p").first().evaluate((el) => { const cs = getComputedStyle(el); return [cs.fontSize, cs.fontWeight, cs.color].join(" "); });
    expect(await name(0)).toBe(await name(8));
    await expect(items.nth(0).locator("p").last()).toContainText("Figma to production code");
  });

  test("sets the list in the page's one size, 14/22, one blank line between projects; the window keeps its own 12/18", async ({ page }) => {
    await choose(page, "list");
    await page.goto("/");
    const type = (sel: string) =>
      page.locator(sel).first().evaluate((e) => {
        const c = getComputedStyle(e);
        return [c.fontFamily, c.fontSize, c.lineHeight].join(" | ");
      });
    const body = await type("body");
    expect(body).toMatch(/^"JetBrains Mono".* \| 14px \| 22px$/);
    expect(await type("#work li:first-child > :first-child")).toBe(body);
    expect(await type("#work li:first-child > p:last-of-type")).toBe(body);
    // One blank line between projects: half a line each side of the dashed rule between them.
    expect(await page.locator("#work ul").evaluate((e) => getComputedStyle(e).rowGap)).toBe("0px");
    expect(await page.locator("#work li").nth(1).evaluate((e) => [getComputedStyle(e).paddingTop, getComputedStyle(e).paddingBottom])).toEqual(["11px", "11px"]);
    expect(await type("[data-window]")).toMatch(/ \| 12px \| 18px$/);
  });

  test("shows no pictures, on hover or ever: a project's images belong on its own page", async ({ page }) => {
    await page.goto("/");
    const list = page.getByRole("region", { name: "All projects" });
    await expect(list.locator("img, figure, svg")).toHaveCount(0);
    await list.getByRole("listitem").filter({ hasText: "Deriv" }).hover();
    await expect(list.locator("img, figure, svg")).toHaveCount(0);
  });
});

test.describe("case studies", () => {
  test("Voy is words and diagrams only", async ({ page }) => {
    await page.goto("/work/voy/");
    await expect(page.locator("h1")).toHaveText("AI Code Components");
    await expect(page.getByText("AI-first Design Engineer", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Apr 2026 – Dec 2026")).toBeVisible();
    await expect(page.locator("main img")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "From a Slack request to a library release" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "The proof" })).toBeVisible();
  });

  test("the Voy page draws the pipeline, the loop and the two plugins", async ({ page }) => {
    await page.goto("/work/voy/");
    for (const name of [
      "From a Slack request to a library release",
      "Skills, run from the terminal",
      "When Figma isn't ready",
      "When a check fails",
      "The two Figma plugins",
      "The agent loop",
    ]) {
      await expect(page.getByRole("heading", { name, level: 3 })).toBeVisible();
    }
    await expect(page.locator("main img")).toHaveCount(0);
    for (const text of ["Figma link", "The right prompt", "Designers fix Figma", "An issue in GitHub", "Token corrective", "Extraction", "organises, directs, consults and delivers", "links repos", "Webflow", "React", "Next.js", "Astro", "Push to GitHub", "build or skip", "Token sync", "Probe", "Library release", "until 100%"]) {
      await expect(page.locator("main").getByText(text).first()).toBeVisible();
    }
  });

  test("every drawing is a figure with its own heading", async ({ page }) => {
    for (const [path, count] of [["/work/voy/", 6], ["/work/booking-engine/", 1]] as const) {
      await page.goto(path);
      const figures = page.locator("section[aria-labelledby='how'] > figure");
      await expect(figures).toHaveCount(count);
      for (let i = 0; i < count; i++) await expect(figures.nth(i).locator("h3")).toHaveCount(1);
    }
  });

  test("the plugin drawings sit right under their titles, with no page styles leaking in", async ({ page }) => {
    await page.goto("/work/voy/");
    const gaps = await page.evaluate(() =>
      [...document.querySelectorAll("[data-drawing='plugins'] h4")].map((h) => {
        const next = h.nextElementSibling!.getBoundingClientRect().top;
        return next - h.getBoundingClientRect().bottom;
      }),
    );
    expect(gaps).toHaveLength(2);
    for (const g of gaps) expect(g).toBeLessThanOrEqual(24);
    const rows = page.locator("[data-drawing='plugins'] ul").first();
    expect(await rows.evaluate((el) => getComputedStyle(el).paddingLeft)).toBe("0px");
  });

  test("the pipeline stacks on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/work/voy/");
    const steps = page.locator("figure", { has: page.getByRole("heading", { name: "From a Slack request to a library release" }) }).locator("ol > li");
    await expect(steps).toHaveCount(9);
    const xs = await steps.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
    expect(new Set(xs).size).toBe(1);
  });

  test("the booking engine draws where money and nights go", async ({ page }) => {
    await page.goto("/work/booking-engine/");
    const fig = page.locator("figure", { has: page.getByRole("heading", { name: "Where the money and the nights go" }) });
    await expect(fig).toBeVisible();
    for (const text of ["Stripe", "Airbnb", "Booking.com", "never double-booked", "a commission set per stay"]) {
      await expect(fig.getByText(text).first()).toBeVisible();
    }
  });

  test("samothraki.com shows its screens and links to the live site", async ({ page }) => {
    await page.goto("/work/samothraki/");
    await expect(page.locator("main img").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Visit samothraki.com" })).toHaveAttribute("href", "https://www.samothraki.com/en");
  });

  test("the booking engine shows its screens and links to samothraki.com", async ({ page }) => {
    await page.goto("/work/booking-engine/");
    await expect(page.locator("h1")).toHaveText("Booking engine");
    await expect(page.locator("main img").first()).toBeVisible();
    await expect(page.getByText("white-label", { exact: false }).first()).toBeVisible();
    const captions = page.locator("main figure > figcaption");
    expect(await captions.count()).toBeGreaterThanOrEqual(7);
    await expect(captions.first()).toContainText(/sample/i);
    await expect(page.getByRole("link", { name: /Visit samothraki\.com/ })).toHaveAttribute("href", "https://www.samothraki.com/en");
  });

  test("samothraki.com links to its style guide and, in the same tab, to the booking engine", async ({ page }) => {
    await page.goto("/work/samothraki/");
    await expect(page.getByRole("link", { name: /See the style guide/ })).toHaveAttribute("href", "https://www.samothraki.com/style-guide");
    const engine = page.getByRole("link", { name: /See the booking engine/ });
    await expect(engine).not.toHaveAttribute("target", "_blank");
    await engine.click();
    await expect(page).toHaveURL(/\/work\/booking-engine\/$/);
  });

  test("each page links on to the next case study", async ({ page }) => {
    await page.goto("/work/voy/");
    await page.getByRole("link", { name: /Next: Booking engine/ }).click();
    await expect(page).toHaveURL(/\/work\/booking-engine\/$/);
  });
});

test.describe("the work as cards", () => {
  for (const path of ["/", "/work/"])
  test(`the work sits centred in the window, as list or cards, edge to edge with each other, on ${path}`, async ({ page }) => {
    // The owner: the cards weren't centred. The page's wide-screen gutter was 120px before the work and 48px after,
    // which a full row of cards shows; now the work, as every page, has the same room either side.
    for (const width of [1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const edges: number[][] = [];
      for (const view of ["list", "cards"] as const) {
        await choose(page, view);
        await page.goto(path);
        const [before, after, left, right] = await page.evaluate(() => {
          const w = document.getElementById("work")!.getBoundingClientRect();
          const items = [...document.querySelectorAll("#work li")].map((li) => li.getBoundingClientRect());
          const l = Math.min(...items.map((r) => r.left));
          const r = Math.max(...items.map((b) => b.right));
          return [l - w.left, w.right - r, l, r].map(Math.round);
        });
        expect(Math.abs(before - after), `${view} at ${width}px on ${path}: ${before}px before, ${after}px after`).toBeLessThanOrEqual(1);
        edges.push([left, right]);
      }
      expect(edges[1], `the cards' edges are the list's at ${width}px`).toEqual(edges[0]);
    }
  });

  const view = (page: import("@playwright/test").Page) => page.getByRole("region", { name: "All projects" }).getByRole("group", { name: "View" });
  const boxes = (page: import("@playwright/test").Page) =>
    page.evaluate(() => {
      const list = document.querySelector("#work ul")!.getBoundingClientRect();
      const tiles = [...document.querySelectorAll("#work li")].map((li) => li.getBoundingClientRect());
      return {
        list: { left: list.left, right: list.right },
        tiles: tiles.map((r) => ({ left: r.left, right: r.right, top: r.top, width: r.width, height: r.height })),
        columns: new Set(tiles.map((r) => Math.round(r.left))).size,
        sideways: document.documentElement.scrollWidth > innerWidth,
      };
    });

  test("on a computer the work page opens on the cards, a periodic table of projects; the switch above turns them into the list and back", async ({ page }) => {
    await page.goto("/work/", { waitUntil: "domcontentloaded" });
    // Cards from the first paint, before any of the page's own scripts have run.
    expect(await page.evaluate(() => document.documentElement.dataset.workView)).toBe("cards");
    const list = view(page).getByRole("button", { name: "List" });
    const cards = view(page).getByRole("button", { name: "Cards" });
    await expect(cards).toHaveAttribute("aria-pressed", "true");
    await expect(list).toHaveAttribute("aria-pressed", "false");
    expect((await boxes(page)).columns).toBe(7);
    await list.click();
    await expect(list).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveAttribute("aria-pressed", "false");
    await expect.poll(async () => (await boxes(page)).columns).toBe(1);
    await cards.click();
    await expect(cards).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => (await boxes(page)).columns).toBe(7);
  });

  test("the home page opens its work on the list, on a computer as on a phone, from the first paint; the cards are a click away", async ({ page }) => {
    // The owner: the work page has the cards, the home page the list.
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      expect(await page.evaluate(() => document.documentElement.dataset.workView), `${width}px`).toBe("list");
      await expect(view(page).getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
      await expect(view(page).getByRole("button", { name: "Cards" })).toHaveAttribute("aria-pressed", "false");
      expect((await boxes(page)).columns, `${width}px`).toBe(1);
    }
    await view(page).getByRole("button", { name: "Cards" }).click();
    await expect.poll(async () => (await boxes(page)).columns).toBe(2);
  });

  test("on a phone the work page opens on the list too, and the cards are a tap away", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/work/");
    await expect(view(page).getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    expect((await boxes(page)).columns).toBe(1);
    await view(page).getByRole("button", { name: "Cards" }).click();
    await expect.poll(async () => (await boxes(page)).columns).toBe(2);
  });

  test("until the visitor chooses, the work page follows the window across the tablet breakpoint", async ({ page }) => {
    await page.goto("/work/");
    expect((await boxes(page)).columns).toBe(7);
    await page.setViewportSize({ width: 600, height: 800 });
    await expect.poll(async () => (await boxes(page)).columns).toBe(1);
    await expect(view(page).getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(async () => (await boxes(page)).columns).toBe(7);
  });

  test("a card is one project: its number, its symbol, its name and its types, and the whole card opens its page", async ({ page }) => {
    await page.goto("/work/");
    const numbers = await page.locator("#work [data-number]").allTextContents();
    expect(numbers).toEqual(Array.from({ length: 56 }, (_, i) => String(i + 1)));
    const card = page.locator("#work li").filter({ hasText: "Euroglass" });
    await expect(card.locator("[data-symbol]")).toHaveText("Er");
    await expect(card.locator("[data-symbol]")).toHaveAttribute("aria-hidden", "true");
    // The symbol is a double-height line of the terminal's own type, as a terminal draws big letters: twice the size
    // and twice the line of the text around it, in the regular weight, on the same grid of lines.
    const type = (e: Element) => { const c = getComputedStyle(e); return { size: parseFloat(c.fontSize), line: parseFloat(c.lineHeight), weight: c.fontWeight, family: c.fontFamily }; };
    const symbol = await card.locator("[data-symbol]").evaluate(type);
    const text = await card.getByRole("link").evaluate(type);
    expect(symbol).toEqual({ size: 2 * text.size, line: 2 * text.line, weight: "400", family: text.family });
    await expect(card.locator("[data-type]")).toHaveText(["website", "branding"]);
    // What was done stays in the list and on the project's page: a card has no room for it.
    await expect(card.getByText("User interface design, user experience")).toBeHidden();
    await expect(card.getByRole("link")).toHaveAccessibleName("Euroglass");
    await card.evaluate((e) => e.scrollIntoView({ block: "center" }));
    const box = (await card.boundingBox())!;
    await page.mouse.click(box.x + 20, box.y + box.height / 2);
    await expect(page).toHaveURL(/\/work\/euroglass\/$/);
  });

  // Safari's engine too: the owner's preview, Ship Studio, is a Mac app and draws with it, as Safari does.
  for (const engine of ["chromium", "webkit"] as const)
  for (const [width, columns] of [[375, 2], [768, 4], [1024, 4], [1280, 6], [1440, 7], [1920, 8]] as const) {
    const where = engine === "webkit" ? "in Safari's engine, " : "";
    test(`${where}at ${width}px the cards run ${columns} to a row, square, from gutter to gutter, every row level`, async ({ page: chrome, playwright }, info) => {
      const safari = engine === "webkit" ? await playwright.webkit.launch() : undefined;
      const page = safari ? await safari.newPage({ baseURL: info.project.use.baseURL }) : chrome;
      try {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/work/");
      await view(page).getByRole("button", { name: "Cards" }).click();
      await expect.poll(async () => (await boxes(page)).columns).toBe(columns);
      const b = await boxes(page);
      expect(Math.abs(b.tiles[0].left - b.list.left)).toBeLessThanOrEqual(1);
      expect(Math.abs(b.tiles[columns - 1].right - b.list.right)).toBeLessThanOrEqual(1);
      for (let i = 0; i < b.tiles.length; i += columns) {
        const row = b.tiles.slice(i, i + columns);
        for (const [j, t] of row.entries()) {
          expect(Math.abs(t.top - row[0].top)).toBeLessThanOrEqual(1);
          expect(Math.abs(t.height - row[0].height)).toBeLessThanOrEqual(1);
          // Every card is its column's width, in every row: a row of short names doesn't shrink.
          expect(Math.abs(t.width - b.tiles[0].width), `card ${i + j + 1}'s width`).toBeLessThanOrEqual(1);
        }
        if (row.length === columns) {
          expect(Math.abs(row[columns - 1].right - b.list.right), `row ${i / columns + 1} reaches the gutter`).toBeLessThanOrEqual(1);
        }
      }
      for (const t of b.tiles) expect(Math.abs(t.height - t.width)).toBeLessThanOrEqual(1);
      expect(b.sideways).toBe(false);
      // A web address breaks before its ending, not inside its word.
      await expect(page.locator("#work li").filter({ hasText: "alexandroupolis.com" }).getByRole("link")).toHaveAccessibleName("alexandroupolis.com");
      // Its two pieces, "alexandroupolis" and ".com", each stay whole on a line.
      const pieces = await page.locator("#work li").filter({ hasText: "alexandroupolis.com" }).getByRole("link").evaluate((a) =>
        [...a.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => {
          const range = document.createRange();
          range.selectNodeContents(n);
          return [n.textContent, range.getClientRects().length];
        }),
      );
      expect(pieces).toEqual([["alexandroupolis", 1], [".com", 1]]);
      // Each card holds its number, symbol, name and types inside its square: nothing spills past an edge.
      const spills = await page.locator("#work li").evaluateAll((lis) =>
        lis.filter((li) => li.scrollHeight > li.clientHeight + 1 || li.scrollWidth > li.clientWidth + 1).map((li) => li.textContent),
      );
      expect(spills).toEqual([]);
      // A type is one word, never broken across lines: when a card's types need two lines, they wrap between words.
      const broken = await page.locator("#work [data-type]").evaluateAll((ts) => ts.filter((t) => t.getClientRects().length > 1).map((t) => t.textContent));
      expect(broken).toEqual([]);
      } finally {
        await safari?.close();
      }
    });
  }

  test("every visit starts afresh: a computer opens the work page on the cards, even after the list was chosen on an earlier visit", async ({ page, context }) => {
    // A choice kept for good by the site before this change is not read.
    await page.addInitScript((keys) => keys.forEach((k) => localStorage.setItem(k, "list")), Object.values(VIEW_KEYS));
    await page.goto("/work/");
    expect((await boxes(page)).columns).toBe(7);
    await view(page).getByRole("button", { name: "List" }).click();
    await expect.poll(async () => (await boxes(page)).columns).toBe(1);
    // A new visit, in a new tab, opens on the cards again.
    const next = await context.newPage();
    await next.goto("/work/");
    expect(await next.evaluate(() => document.documentElement.dataset.workView)).toBe("cards");
    await expect(view(next).getByRole("button", { name: "Cards" })).toHaveAttribute("aria-pressed", "true");
  });

  test("the visitor's choice is kept for the visit, page by page: through a reload, from the first paint, back from a project's page, on any screen", async ({ page }) => {
    await page.goto("/work/");
    await view(page).getByRole("button", { name: "List" }).click();
    await page.reload({ waitUntil: "domcontentloaded" });
    expect(await page.evaluate(() => document.documentElement.dataset.workView)).toBe("list");
    await expect(view(page).getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    await page.locator("#work li").filter({ hasText: "Fundmap" }).getByRole("link").click();
    await expect(page).toHaveURL(/\/work\/fundmap\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/work\/$/);
    expect((await boxes(page)).columns).toBe(1);
    // Each page keeps its own: the cards chosen on the home page stay there, and the work page keeps its list.
    const nav = page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("link", { name: "Tasos:" }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/");
    await expect.poll(async () => (await boxes(page)).columns).toBe(1);
    await view(page).getByRole("button", { name: "Cards" }).click();
    await expect.poll(async () => (await boxes(page)).columns).toBe(7);
    await nav.getByRole("link", { name: "Work" }).click();
    await expect(page).toHaveURL(/\/work\/$/);
    await expect.poll(async () => (await boxes(page)).columns).toBe(1);
    await page.goBack();
    await expect.poll(async () => (await boxes(page)).columns).toBe(7);
    await page.goForward();
    await expect(page).toHaveURL(/\/work\/$/);
    // The choice is the visitor's, not the screen's: it holds on a phone too.
    await view(page).getByRole("button", { name: "Cards" }).click();
    await page.setViewportSize({ width: 375, height: 800 });
    await page.reload();
    expect((await boxes(page)).columns).toBe(2);
  });

  test("the switch works from the keyboard, and both views pass an accessibility check", async ({ page }) => {
    await page.goto("/work/");
    const list = view(page).getByRole("button", { name: "List" });
    const cards = view(page).getByRole("button", { name: "Cards" });
    for (const b of [list, cards]) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    expect((await new AxeBuilder({ page }).include("#work").analyze()).violations.map((v) => v.id)).toEqual([]);
    await list.focus();
    await page.keyboard.press("Enter");
    await expect(list).toHaveAttribute("aria-pressed", "true");
    expect((await new AxeBuilder({ page }).include("#work").analyze()).violations.map((v) => v.id)).toEqual([]);
    await cards.focus();
    await page.keyboard.press("Space");
    await expect(cards).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("project pages", () => {
  const NEVER = /mydrupal\.gr|honda-motorcycles\.gr|elite\.com\.gr|withintelligence\.com|hfm\.global|playfields\.co|t-caine\.com|fotografiaencurs\.org|facebook\.com\/pitsos/i;
  const luminance = (rgb: string) => {
    const [r, g, b] = rgb.match(/[\d.]+/g)!.map(Number);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  };

  test("every project in the list has its own page: one heading, every picture loads, nothing scrolls sideways on a phone", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/");
    const links = page.getByRole("region", { name: "All projects" }).getByRole("link");
    // Past the eight case studies, whose pages the every-page checks above cover.
    const projects = (await links.evaluateAll((as) => as.map((a) => ({ href: a.getAttribute("href") ?? "", name: (a.textContent ?? "").trim() })))).slice(8);
    expect(projects).toHaveLength(48);
    for (const { href, name } of projects) {
      await page.goto(href);
      await expect(page.locator("h1"), href).toHaveCount(1);
      await expect(page.locator("h1"), href).toContainText(name);
      const pictures = await page.locator("main img").evaluateAll(async (imgs) => {
        const all = imgs as HTMLImageElement[];
        for (const i of all) i.loading = "eager";
        await Promise.all(all.map((i) => i.decode().catch(() => undefined)));
        return all.map((i) => ({ src: i.getAttribute("src"), width: i.naturalWidth, alt: i.alt }));
      });
      expect(pictures.length, href).toBeGreaterThan(0);
      for (const p of pictures) {
        expect(p.width, `${href} ${p.src}`).toBeGreaterThan(0);
        expect(p.alt.length, `${href} ${p.src}`).toBeGreaterThan(10);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), href).toBe(true);
      const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
      expect(hrefs.filter((h) => NEVER.test(h)), href).toEqual([]);
    }
  });

  for (const [path, pictures] of [["/work/euroglass/", 1], ["/work/voy/", 0]] as const) {
    test(`${path} opens on its band, in the page's own light: its type, its name, its words and its first picture if it has one`, async ({ page }) => {
      await page.goto(path);
      const band = page.locator("[data-band]");
      await expect(band).toHaveCount(1);
      // One colour throughout: the band shows the light page through it, and its words read on it.
      expect(await band.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
      const ground = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(luminance(ground)).toBeGreaterThan(0.9);
      await expect(band.locator("h1")).toHaveCount(1);
      const title = await band.locator("h1").evaluate((e) => getComputedStyle(e).color);
      expect(contrast(title, ground), `${title} on ${ground}`).toBeGreaterThanOrEqual(4.5);
      const words = await band.locator("p").first().evaluate((e) => getComputedStyle(e).color);
      expect(contrast(words, ground), `${words} on ${ground}`).toBeGreaterThanOrEqual(4.5);
      await expect(band.locator("img")).toHaveCount(pictures);
      // The band starts right under the title bar: no light strip above it.
      const bar = (await page.locator("[data-navbar]").boundingBox())!;
      expect((await band.boundingBox())!.y).toBeLessThanOrEqual(bar.y + bar.height + 1);
    });
  }

  test("a project's page wears its colours as its card does: its name in its first type's, each type in its own, its prompts and bullets too", async ({ page }) => {
    await page.goto("/work/voy-webflow/");
    const band = page.locator("[data-band]");
    const colour = (l: import("@playwright/test").Locator, pseudo: string | null = null) => l.evaluate((e, p) => getComputedStyle(e, p).color, pseudo);
    // On the band, in the light page's own colours: the types' light shades, design-system yellow, website blue.
    expect(await colour(band.locator("h1"))).toBe("rgb(139, 114, 5)");
    await expect(band.locator("[data-type]")).toHaveText(["design-system", "website"]);
    expect(await band.locator("[data-type]").evaluateAll((ts) => ts.map((t) => getComputedStyle(t).color))).toEqual(["rgb(139, 114, 5)", "rgb(37, 41, 216)"]);
    // The title's prompt stays grey, as a terminal's does.
    expect(await colour(band.locator("h1"), "::before")).toBe(await colour(band.locator("dt").first()));
    // On the light page under it, the first type's light shade marks each heading's prompt and each bullet.
    const did = page.locator("section[aria-labelledby='did']");
    expect(await colour(did.locator("h2"), "::before")).toBe("rgb(139, 114, 5)");
    expect(await did.locator("li").first().evaluate((e) => getComputedStyle(e, "::marker").color)).toBe("rgb(139, 114, 5)");
    expect(await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa"]).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    // In dark mode, the band takes the dark page's shades, as the whole page does.
    await page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" }).click();
    expect(await colour(band.locator("h1"))).toBe("rgb(249, 217, 73)");
    expect(await band.locator("[data-type]").evaluateAll((ts) => ts.map((t) => getComputedStyle(t).color))).toEqual(["rgb(249, 217, 73)", "rgb(142, 144, 255)"]);
  });

  test("a case study names its type as the list does: the word in its colour, not a capitalised label", async ({ page }) => {
    await page.goto("/work/samothraki/");
    const band = page.locator("[data-band]");
    const type = band.locator("[data-type]");
    await expect(type).toHaveText(["product"]);
    expect(await type.evaluate((t) => [getComputedStyle(t).color, getComputedStyle(t).textTransform])).toEqual(["rgb(61, 131, 49)", "none"]);
    expect(await band.locator("h1").evaluate((e) => getComputedStyle(e).color)).toBe("rgb(61, 131, 49)");
  });

  // Every page the site is built with, the style guide and every project included, so a new page keeps the rule too.
  const PAGES = readdirSync("out", { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith("index.html") && !f.startsWith("404"))
    .map((f) => `/${f.replace(/index\.html$/, "")}`)
    // A project's build, kept as a copy of how it was made (Voy Webflow's), is its own page, not the site's.
    .filter((p) => p !== "/" && !p.endsWith("/build/"))
    .sort();
  test("the one-size check below covers every inner page", () => {
    expect(PAGES).toContain("/design-system/");
    expect(PAGES).toContain("/word-ascii/");
    expect(PAGES.length).toBeGreaterThan(50);
  });
  for (const path of PAGES) {
    test(`${path} is set in the one size: every word 14/22, the title its double, 28/44`, async ({ page }) => {
      await page.goto(path);
      const sizes = await page.evaluate(() => {
        const own = "[data-window], [data-drawing], figure, pre, button";
        const seen = new Set<string>();
        for (const el of document.querySelectorAll("main :is(p, li, dt, dd, h2, h3, a, td, th)")) {
          if (el.closest(own) || !(el as HTMLElement).innerText.trim()) continue;
          const c = getComputedStyle(el);
          seen.add(`${c.fontSize}/${c.lineHeight}`);
        }
        const h1 = getComputedStyle(document.querySelector("main h1")!);
        return { text: [...seen], title: `${h1.fontSize}/${h1.lineHeight}` };
      });
      expect(sizes.text).toEqual(["14px/22px"]);
      expect(sizes.title).toBe("28px/44px");
    });
  }

  // The style guide lists the weights the site draws, and what each sets. A word in any other weight, from a rule or
  // a browser's own default, is one the guide doesn't own; a section heading in the body's weight reads as a line.
  const LISTED = designSystem.type.weights.map(([name]) => String(tokens.weight[name]));
  for (const path of ["/", ...PAGES]) {
    test(`${path} sets its words in the style guide's weights: section headings bold, nothing in a weight it doesn't list`, async ({ page }) => {
      await page.goto(path);
      const found = await page.evaluate(() => {
        const shown = (el: Element) => {
          const r = el.getBoundingClientRect();
          return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== "hidden";
        };
        const weights: Record<string, string> = {};
        for (const el of document.querySelectorAll("body *")) {
          if (![...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()) || !shown(el)) continue;
          weights[getComputedStyle(el).fontWeight] ??= `<${el.tagName.toLowerCase()}> ${el.textContent!.trim().slice(0, 40)}`;
        }
        const headings = [...document.querySelectorAll("main h2")]
          .filter((h) => !h.closest("[data-window], [data-drawing], figure") && shown(h))
          .map((h) => [h.textContent!.trim(), getComputedStyle(h).fontWeight]);
        return { weights, headings };
      });
      for (const [weight, example] of Object.entries(found.weights)) expect(LISTED, `${weight}, as in ${example}`).toContain(weight);
      for (const [heading, weight] of found.headings) expect(weight, heading).toBe(String(tokens.weight.bold));
    });
  }

  test("Euroglass's page says what it is, what kind of work, and where to see it", async ({ page }) => {
    await page.goto("/work/euroglass/");
    const band = page.locator("[data-band]");
    await expect(band.locator("[data-type]")).toHaveText(["website", "branding"]);
    await expect(band).toContainText("a leading player in the Greek glass packaging market");
    await expect(band).toContainText("Corporate Identity & Website");
    await expect(band).toContainText("Pointblank");
    const site = page.getByRole("link", { name: /Visit euro-glass\.com\.gr/ });
    await expect(site).toHaveAttribute("href", "http://www.euro-glass.com.gr");
    await expect(site).toHaveAttribute("target", "_blank");
    await expect(page.getByRole("link", { name: /See it on outboxed\.net/ })).toHaveAttribute("href", "https://www.outboxed.net/projects/euroglass.html");
  });

  test("a case study's tab names the work once: its title, then whose it is only when that says something more", async ({ page }) => {
    // "samothraki.com, samothraki.com" read as a stutter, in the tab and in search results.
    for (const [path, title] of [
      ["/work/voy/", "AI Code Components, Voy"],
      ["/work/samothraki/", "samothraki.com"],
      ["/work/alexandroupolis/", "alexandroupolis.com"],
      ["/work/tasos-portfolio/", "tasos.outboxed.net"],
    ] as const) {
      await page.goto(path);
      await expect(page, path).toHaveTitle(`${title} · Anastasios (Tasos) Koutsofavas`);
    }
  });

  test("this site's case study tells how and why it was built, in the site's own role, with its pictures, its proof and its code", async ({ page }) => {
    await page.goto("/work/alexandroupolis/");
    await page.getByRole("link", { name: "Next: tasos.outboxed.net" }).click();
    await expect(page).toHaveURL(/\/work\/tasos-portfolio\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("tasos.outboxed.net");
    const main = page.locator("main");
    const meta = await main.locator("dl").first().locator("div").evaluateAll((ds) => ds.map((d) => [d.querySelector("dt")?.textContent, d.querySelector("dd")?.textContent]));
    expect(meta).toEqual([
      ["Role", "AI-first Design Engineer"],
      ["Project", "tasos.outboxed.net"],
      ["Dates", "Dec 2026"],
    ]);
    await expect(page.getByRole("region", { name: "The proof" })).toContainText("Over 900 tests run before every upload: if one fails, nothing goes live.");
    await expect(main.locator("img")).toHaveCount(4);
    for (const img of await main.locator("img").all()) expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    const code = page.getByRole("link", { name: /See the code on GitHub/ });
    await expect(code).toHaveAttribute("href", "https://github.com/anastasioskoutsofavas-cyber/tasos-portfolio");
    await expect(code).toHaveAttribute("target", "_blank");
    await expect(page.getByRole("link", { name: "See the style guide" })).toHaveAttribute("href", "/design-system/");
    await expect(page.getByRole("link", { name: "See the Word-ASCII skill" })).toHaveAttribute("href", "/word-ascii/");
    await expect(main).not.toContainText(/playwright/i);
    // The last study leads back to the first.
    await expect(page.getByRole("link", { name: "Next: AI Code Components" })).toHaveAttribute("href", "/work/voy/");
  });

  test("Voy Webflow's page tells the owner's account, its scores and where to see it all", async ({ page }) => {
    await page.goto("/work/voy-webflow/");
    const main = page.locator("main");
    await expect(main).toContainText("more than 140 components");
    await expect(main).toContainText("100% self-serve");
    const results = page.getByRole("region", { name: "Results" });
    await expect(results).toContainText("PageSpeed Insights on mobile, for the assessment build, 17 December 2026");
    const pairs = await results.locator("dl > div").evaluateAll((ds) => ds.map((d) => [d.querySelector("dt")?.textContent, d.querySelector("dd")?.textContent]));
    expect(pairs).toEqual([
      ["Performance", "99"],
      ["Accessibility", "100"],
      ["Best Practices", "100"],
      ["SEO", "100"],
      ["First Contentful Paint", "1.7 s"],
      ["Largest Contentful Paint", "1.7 s"],
      ["Total Blocking Time", "80 ms"],
      ["Cumulative Layout Shift", "0.002"],
      ["Speed Index", "1.9 s"],
    ]);
    await expect(page.getByRole("link", { name: /Visit joinvoy\.com/ })).toHaveAttribute("href", "https://www.joinvoy.com/");
    // The build's Webflow address went with the owner's account: the build is kept here now (the next test).
    await expect(main.locator('a[href*="webflow.io"]')).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Read the PageSpeed Insights report/ })).toHaveAttribute("href", /^https:\/\/pagespeed\.web\.dev\/analysis\/https-voy-assessment-webflow-io\//);
    const study = page.getByRole("link", { name: "Read the AI Code Components case study" });
    await expect(study).toHaveAttribute("href", "/work/voy/");
    await expect(study).not.toHaveAttribute("target", "_blank");
    await expect(main.locator("img")).toHaveCount(4);
  });

  test("Voy Webflow's page shows the build itself, a copy kept here, labelled, that loads nothing from anywhere else", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", (r) => asked.push(r.url()));
    await page.goto("/work/voy-webflow/");
    const build = page.getByRole("region", { name: "The build" });
    await expect(build).toContainText("The assessment build, kept here as a copy: scroll inside it, or open it on its own.");
    const frame = build.locator("iframe");
    await expect(frame).toHaveAttribute("src", "/work/voy-webflow/build/index.html");
    await expect(frame).toHaveAttribute("title", "Voy’s home page, my Webflow build: a copy kept here");
    await frame.scrollIntoViewIfNeeded();
    const inside = page.frameLocator("main iframe");
    await expect(inside.locator("h1")).toHaveText("Weight loss built for your health");
    const note = inside.getByRole("note");
    await expect(note).toHaveText("My Webflow build of Voy’s home page, kept here as a copy. Voy’s own site is joinvoy.com.");
    await expect(note.getByRole("link", { name: "joinvoy.com" })).toHaveAttribute("href", "https://www.joinvoy.com/");
    await expect(build.getByRole("link", { name: /Open the build on its own/ })).toHaveAttribute("href", "/work/voy-webflow/build/index.html");
    // The frame, its border included, is as wide as the pictures, and tall enough to read a section of the page.
    const [box, picture] = [await frame.locator("..").boundingBox(), await page.locator("main figure").last().boundingBox()];
    expect(Math.round(box!.width)).toBe(Math.round(picture!.width));
    expect(box!.height).toBeGreaterThan(500);
    await page.waitForLoadState("networkidle");
    const here = new URL(page.url()).origin;
    expect(asked.filter((u) => /^https?:/.test(u) && new URL(u).origin !== here)).toEqual([]);
  });

  test("a project page leads on to the next project in the list, and the last back to the first", async ({ page }) => {
    await page.goto("/work/voy-webflow/");
    await expect(page.getByRole("navigation", { name: "Projects" }).getByRole("link")).toHaveAttribute("href", "/work/deriv/");
    await page.goto("/work/messinia/");
    await expect(page.getByRole("navigation", { name: "Projects" }).getByRole("link")).toHaveAttribute("href", "/work/voy-webflow/");
  });
});

test.describe("the Word-ASCII skill", () => {
  test("offers the skill as a zip that downloads, the size it says, with pictures made with it", async ({ page, request }) => {
    await page.goto("/word-ascii/");
    const link = page.getByRole("link", { name: /Download word-ascii\.zip/ });
    await expect(link).toHaveAttribute("href", "/downloads/word-ascii.zip");
    await expect(link).toContainText("(ZIP, 1.4 MB)");
    const zip = await request.get("/downloads/word-ascii.zip");
    expect(zip.status()).toBe(200);
    const bytes = (await zip.body()).length;
    expect(bytes / 1e6).toBeGreaterThan(1.35);
    expect(bytes / 1e6).toBeLessThan(1.45);
    expect((await zip.body()).subarray(0, 2).toString()).toBe("PK");
    const pictures = page.getByRole("main").getByRole("img");
    await expect(pictures).toHaveCount(6);
    for (const alt of await pictures.evaluateAll((imgs) => imgs.map((i) => i.getAttribute("alt") ?? ""))) expect(alt.length).toBeGreaterThan(10);
  });

  test("names itself in the window's title", async ({ page }) => {
    await page.goto("/word-ascii/");
    await expect(page.locator("[data-title]").first()).toContainText("Tasos — Word-ASCII");
  });

  // The four avatars fill their rows: one to a row on a phone, two, then all four, never three and one, and never
  // short of the covers' edge with an empty column after them.
  for (const [width, columns] of [[375, 1], [768, 2], [1024, 2], [1280, 4], [1440, 4], [1920, 4]] as const) {
    test(`at ${width}px its four avatars run ${columns} to a row, every row full and ending where the covers do`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/word-ascii/");
      const lists = page.locator("section[aria-labelledby='examples'] > ul");
      const box = (ul: Element) => {
        const b = ul.getBoundingClientRect();
        const items = [...ul.children].map((li) => {
          const r = li.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, width: r.width };
        });
        return { left: b.left, right: b.right, items };
      };
      const avatars = await lists.nth(0).evaluate(box);
      const covers = await lists.nth(1).evaluate(box);
      expect(avatars.items).toHaveLength(4);
      const rows: (typeof avatars.items)[] = [];
      for (const item of avatars.items) {
        const row = rows.find((r) => Math.abs(r[0].top - item.top) <= 1);
        if (row) row.push(item);
        else rows.push([item]);
      }
      expect(rows.map((r) => r.length)).toEqual(Array(4 / columns).fill(columns));
      for (const [i, row] of rows.entries()) {
        expect(Math.abs(row[0].left - covers.left), `row ${i + 1} starts where the covers do`).toBeLessThanOrEqual(1);
        expect(Math.abs(row[row.length - 1].right - covers.right), `row ${i + 1} ends where the covers do`).toBeLessThanOrEqual(1);
      }
      for (const item of avatars.items) expect(Math.abs(item.width - avatars.items[0].width)).toBeLessThanOrEqual(1);
    });
  }
});

test.describe("design system", () => {
  test("lists the work's card columns beside the gutters, at each of the page's breakpoints", async ({ page }) => {
    await page.goto("/design-system/");
    await expect(section(page, "Space")).toContainText(
      "The work as cards: 2 columns from any width, 4 from 768px, 6 from 1280px, 7 from 1440px, 8 from 1920px.",
    );
  });

  const section = (page: import("@playwright/test").Page, name: string) =>
    page.locator("section", { has: page.getByRole("heading", { name, level: 2, exact: true }) });

  test("reads every name, value and word whole, from a 320px phone up, and never scrolls sideways", async ({ page }) => {
    // "--term-inset" split after its hyphen reads as two names, "#ffff" over "ff" is no colour, "lig" over "ht" no word:
    // a table's words wrap only at their spaces. React writes "--color-{name}" as two pieces of text side by side, so
    // those are read as one; a word's lines are counted by where its boxes sit, not by how many there are.
    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/design-system/");
      const split = await page.locator("main").evaluate((main) => {
        const lines = (r: Range | Element) => new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size;
        const found = [...main.querySelectorAll("code")].filter((c) => c.textContent!.startsWith("--") && lines(c) > 1).map((c) => c.textContent!);
        for (const cell of main.querySelectorAll("td, th")) {
          const runs: Text[][] = [];
          const walk = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
            const run = runs.at(-1);
            if (run && n.previousSibling === run.at(-1)) run.push(n);
            else runs.push([n]);
          }
          for (const run of runs) {
            const text = run.map((n) => n.data).join("");
            const at = (i: number): [Text, number] => {
              for (const n of run) {
                if (i <= n.data.length) return [n, i];
                i -= n.data.length;
              }
              return [run.at(-1)!, run.at(-1)!.data.length];
            };
            for (const m of text.matchAll(/\S+/g)) {
              const r = document.createRange();
              r.setStart(...at(m.index!));
              r.setEnd(...at(m.index! + m[0].length));
              if (lines(r) > 1) found.push(m[0]);
            }
          }
        }
        return found;
      });
      expect(split, `${width}px`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test("on a phone, each colour's values stack under its name, each with its mode's word, and nothing serious for a screen reader", async ({ page }) => {
    // Three columns of whole names and values are wider than a phone, so a colour reads down: its name, then its light
    // value, then its dark. The header row is out of sight there, so each value carries its mode's word itself.
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/design-system/");
    const colour = section(page, "Colour");
    for (const name of ["--color-paper", "--ansi-purple"]) {
      const row = colour.getByRole("row").filter({ hasText: name });
      const box = async (text: string) => (await row.getByText(text, { exact: true }).boundingBox())!;
      const [named, light, dark] = [await box(name), await box("Light"), await box("Dark")];
      expect(light.y, name).toBeGreaterThan(named.y);
      expect(dark.y, name).toBeGreaterThan(light.y);
    }
    const { violations } = await new AxeBuilder({ page }).include("main").analyze();
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
    // On a wide screen the header row names each column, so the words aren't said twice.
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(colour.getByRole("row").filter({ hasText: "--color-paper" }).getByText("Light", { exact: true })).toBeHidden();
  });

  test("on a phone, what each glyph and each drawing value means reads across the screen, not down a narrow column", async ({ page }) => {
    // Beside a name of up to 16 letters, a third column leaves a phone room for a word or two a line, so
    // "A message: an answer, or what was done" ran down six lines. Under its name it takes one or two.
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/design-system/");
    for (const heading of ["Claude Code’s parts", "Diagrams"]) {
      const tall = await section(page, heading).locator("tbody tr").evaluateAll((rows) =>
        rows
          .map((row) => {
            const r = document.createRange();
            r.selectNodeContents(row.lastElementChild!);
            return { said: row.lastElementChild!.textContent!, lines: new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size };
          })
          .filter((m) => m.lines > 2)
          .map((m) => `${m.said} (${m.lines} lines)`),
      );
      expect(tall, heading).toEqual([]);
    }
  });

  test("shows the window, both modes' colours with their contrast, Claude Code's colours and the project types", async ({ page }) => {
    await page.goto("/design-system/");
    for (const h of ["The window", "Colour", "Type", "Space", "Focus", "Claude Code’s parts", "Diagrams", "Motion"]) {
      await expect(page.getByRole("heading", { name: h, level: 2, exact: true })).toBeVisible();
    }
    // The look borrows from two companies' products, so the page says plainly it isn't theirs.
    await expect(page.locator("main > header")).toContainText("The look follows macOS Terminal and Claude Code; not affiliated with Apple or Anthropic.");
    const colour = section(page, "Colour");
    for (const v of ["#1d7374", "#61d4d5", "#2529d8", "#8e90ff", "#181818", "#e4e4e4", "#a8a8a8", "#8700ff", "#af87ff", "#e20378", "#fd5db1"]) {
      await expect(colour.getByText(v, { exact: true }).first()).toBeVisible();
    }
    for (const type of ["ai-pipeline", "product", "design-system", "website", "branding"]) {
      await expect(colour.getByText(type, { exact: true }).first()).toBeVisible();
    }
    const ratios = await colour.locator("[data-ratio]").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-ratio"))));
    expect(ratios.length).toBeGreaterThan(15);
    expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
    await expect(page.locator("main").getByText(/\bInter\b/)).toHaveCount(0);
  });

  test("ends with a bonus, the Word-ASCII skill, linked to its own page", async ({ page }) => {
    await page.goto("/design-system/");
    const headings = await page.locator("main h2").allTextContents();
    expect(headings.at(-1)).toBe("Bonus: the Word-ASCII skill");
    const bonus = section(page, "Bonus: the Word-ASCII skill");
    await expect(bonus).toContainText("a picture drawn with your own words");
    await bonus.getByRole("link", { name: "Get the Word-ASCII skill" }).click();
    await expect(page).toHaveURL(/\/word-ascii\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Word-ASCII, a skill for Claude");
  });

  test("shows Claude Code's parts live; a question takes a letter, the arrows and its own words", async ({ page }) => {
    await page.goto("/design-system/");
    const parts = section(page, "Claude Code’s parts");
    const q = parts.getByRole("group", { name: "What’s it about?" });
    const radios = q.getByRole("radio");
    await radios.first().focus();
    await page.keyboard.press("c");
    await expect(radios.nth(2)).toBeChecked();
    await page.keyboard.press("ArrowUp");
    await expect(radios.nth(1)).toBeChecked();
    // The own-words field is seen, on the rest of its line, takes a click, and choosing it is choosing Other.
    const own = await q.getByRole("textbox", { name: "Other" }).evaluate((f) => {
      const words = f.closest("label")!.querySelector("span:not([aria-hidden])")!.getBoundingClientRect();
      const box = f.getBoundingClientRect();
      return { opacity: getComputedStyle(f).opacity, startsAfterTheWords: box.left >= words.right, oneLine: box.height <= 23 };
    });
    expect(own).toEqual({ opacity: "1", startsAfterTheWords: true, oneLine: true });
    await q.getByRole("textbox", { name: "Other" }).click();
    await expect(q.getByRole("textbox", { name: "Other" })).toBeFocused();
    await expect(radios.last()).toBeChecked();
    await page.keyboard.press("ArrowUp");
    await q.getByRole("textbox", { name: "Other" }).fill("A talk");
    await expect(radios.last()).toBeChecked();
    const dot = await parts.locator("[data-part='message']").first().evaluate((e) => getComputedStyle(e, "::before").content);
    expect(dot).toContain("●");
    await expect(parts.getByRole("list", { name: "Status line" }).getByRole("listitem")).toHaveCount(4);
  });
});

test.describe("CV", () => {
  test("is the master CV, newest role first, with LinkedIn as the contact", async ({ page }) => {
    await page.goto("/cv/");
    await expect(page.locator("h1")).toContainText("Koutsofavas");
    const roles = page.getByRole("region", { name: "Experience" }).getByRole("heading", { level: 3 });
    await expect(roles.first()).toContainText("AI-first Design Engineer");
    await expect(page.getByRole("link", { name: /LinkedIn/ }).first()).toHaveAttribute("href", "https://www.linkedin.com/in/tasoskapa/");
  });

  test("colours each role as the home colours its projects: its types written out in their colours, its bullets in its first", async ({ page }) => {
    await page.goto("/cv/");
    const roles = page.locator("section[aria-labelledby='experience'] > ol > li");
    const voy = roles.first();
    await expect(voy.locator("[data-type]")).toHaveText(["ai-pipeline", "product", "design-system", "website"]);
    // The types' light shades on the light page: purple, green, yellow, and the blue websites wear.
    expect(await voy.locator("[data-type]").evaluateAll((ts) => ts.map((t) => getComputedStyle(t).color))).toEqual(["rgb(135, 0, 255)", "rgb(61, 131, 49)", "rgb(139, 114, 5)", "rgb(37, 41, 216)"]);
    expect(await voy.locator("ul > li").first().evaluate((e) => getComputedStyle(e, "::marker").color)).toBe("rgb(135, 0, 255)");
    // A role by its own company line: other roles' bullets name some of the same companies.
    const role = (company: string) => roles.filter({ has: page.locator("p", { hasText: new RegExp(`^${company} ·`) }) });
    await expect(role("HeliosX Group").locator("[data-type]")).toHaveText(["website"]);
    await expect(role("Eucalyptus").locator("[data-type]")).toHaveText(["design-system"]);
    expect(await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa"]).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
  });

  for (const [width, size] of [[375, 112], [1470, 160]] as const) {
    test(`shows the word-portrait avatar beside the name, sharp and clear of the text (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/cv/");
      const avatar = page.locator("header img").first();
      await expect(avatar).toHaveAttribute("alt", /Anastasios \(Tasos\) Koutsofavas/);
      await expect(avatar).toHaveJSProperty("complete", true);
      // The chosen file's real pixels: naturalWidth on a srcset image is scaled by its density.
      const { natural, shown } = await avatar.evaluate(async (i: HTMLImageElement) => {
        const file = new Image();
        file.src = i.currentSrc;
        await file.decode();
        return { natural: file.naturalWidth, shown: i.getBoundingClientRect().width };
      });
      expect(shown).toBeCloseTo(size, 0);
      expect(natural).toBeGreaterThanOrEqual(shown * 2);
      const a = (await avatar.boundingBox())!;
      const h = (await page.locator("h1").boundingBox())!;
      expect(a.x + a.width <= h.x || h.x + h.width <= a.x || a.y + a.height <= h.y || h.y + h.height <= a.y).toBe(true);
    });
  }
});

test("the tab shows the site's own icon, a prompt and a block cursor, not Next.js's; phones get it for the home screen", async ({ page, request }) => {
  await page.goto("/");
  const svg = page.locator('head link[rel="icon"][type="image/svg+xml"]');
  await expect(svg).toHaveCount(1);
  const mark = await (await request.get((await svg.getAttribute("href"))!)).text();
  expect(mark).toContain('data-mark="prompt"');
  const apple = page.locator('head link[rel="apple-touch-icon"]');
  await expect(apple).toHaveAttribute("sizes", "180x180");
  expect((await request.get((await apple.getAttribute("href"))!)).ok()).toBe(true);
  const ico = await request.get("/favicon.ico");
  expect(ico.ok()).toBe(true);
  // Not the default icon Next.js starts every project with.
  const { createHash } = await import("node:crypto");
  expect(createHash("sha1").update(await ico.body()).digest("hex")).not.toBe("9bd95591db1b6ee579ed9485a4d4a957e7a90354");
});

test.describe("footer", () => {
  for (const path of ["/", "/work/voy/", "/cv/"]) {
    test(`on ${path} it is the window's last lines: the code and the status line`, async ({ page }) => {
      await page.goto(path);
      const footer = page.locator("body > footer, footer").last();
      // A message goes through the terminal: the footer holds no form while scripts run.
      expect(await footer.locator("#contact, form").count()).toBe(0);
      // The code on GitHub, and the status line: LinkedIn and the free skill. No pills, no photo, no place name.
      const lines = footer.locator(":scope > p");
      await expect(lines).toHaveCount(2);
      await expect(lines.first()).toHaveText("git clone github.com/anastasioskoutsofavas-cyber/tasos-portfolio (opens in a new tab) # this site’s code");
      await expect(lines.first().getByRole("link")).toHaveAttribute("href", "https://github.com/anastasioskoutsofavas-cyber/tasos-portfolio");
      expect((await lines.first().boundingBox())!.height).toBeLessThanOrEqual(22 + 1);
      await expect(lines.last()).toHaveText(
        "© 2026 Anastasios (Tasos) Koutsofavas · LinkedIn (opens in a new tab) · Word-ASCII skill (free) · Weather by Open-Meteo (opens in a new tab)",
      );
      // The weather in the window's title is Open-Meteo's, which is CC BY 4.0: every page credits it.
      await expect(lines.last().getByRole("link", { name: /Open-Meteo/ })).toHaveAttribute("href", "https://open-meteo.com/");
      await expect(lines.last().getByRole("link", { name: /LinkedIn/ })).toHaveAttribute("href", "https://www.linkedin.com/in/tasoskapa/");
      await expect(footer.getByRole("link", { name: "Word-ASCII skill" })).toHaveAttribute("href", "/word-ascii/");
      await expect(footer).not.toContainText("London");
      expect(await footer.evaluate((f) => getComputedStyle(f, "::after").backgroundImage)).toBe("none");
      expect(await footer.evaluate((f) => parseFloat(getComputedStyle(f).paddingBottom))).toBeGreaterThanOrEqual(48);
      expect(await new AxeBuilder({ page }).include("footer").withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    });
  }
});

// The owner: a message goes through the terminal, not the nav or the footer. Typing "message", or any of the usual
// words, starts Claude Code's questions in the terminal, answered at its own prompt.
test.describe("the terminal's questions", () => {
  type Post = Record<string, string>;
  /** Answers the handler as the server would, and keeps what was posted. */
  async function handler(page: import("@playwright/test").Page, ok = true) {
    const posts: Post[] = [];
    await page.unroute("**/api/contact.php");
    await page.route("**/api/contact.php", async (route) => {
      posts.push(Object.fromEntries(new URLSearchParams(route.request().postData() ?? "")));
      await route.fulfill({ status: ok ? 200 : 500, contentType: "application/json", body: JSON.stringify({ ok }) });
    });
    return posts;
  }
  const term = (page: import("@playwright/test").Page) => page.locator("[data-window]");
  const prompt = (page: import("@playwright/test").Page) => term(page).getByRole("textbox", { name: /Ask a question/ });
  async function begin(page: import("@playwright/test").Page, words = "message") {
    await prompt(page).fill(words);
    await prompt(page).press("Enter");
    await expect(term(page).getByRole("group", { name: /What’s it about\?/ })).toBeVisible();
  }
  const axe = (page: import("@playwright/test").Page) =>
    new AxeBuilder({ page }).include("[data-window]").withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze().then((r) => r.violations.map((v) => v.id));

  test("neither the nav nor the footer offers a form: the terminal is the way in", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-navbar]").getByRole("link", { name: "Contact" })).toHaveCount(0);
    expect(await page.locator("#contact, footer form").count()).toBe(0);
    await expect(term(page)).toContainText("message");
    // "?" opens the questions, and the status line says so where Claude Code says "? for shortcuts".
    await expect(term(page).getByRole("list", { name: "Status" })).toContainText("? to message me");
  });

  for (const words of ["message", "send me a message", "how do I get in touch?", "email", "?"]) {
    test(`"${words}" starts the questions`, async ({ page }) => {
      await page.goto("/");
      await begin(page, words);
    });
  }

  test("four questions, one at a time, answered from the keyboard alone at the terminal's prompt, then sent", async ({ page }) => {
    const posts = await handler(page);
    await page.goto("/");
    await begin(page);
    const t = term(page);
    const topic = t.getByRole("group", { name: /What’s it about\?/ });
    await expect(topic).toContainText("1 of 4");
    await expect(topic.getByRole("radio")).toHaveCount(4);
    expect(await axe(page)).toEqual([]);
    await expect(topic.getByRole("radio").first()).toBeFocused();
    // A letter picks outright, as Claude Code's do.
    await page.keyboard.press("b");
    const message = t.getByRole("textbox", { name: "What would you like to say?" });
    await expect(message).toBeFocused();
    await expect(t).toContainText("2 of 4");
    // The answer so far stays above, as Claude Code keeps what you answered.
    await expect(t.getByRole("log")).toContainText("What’s it about? → Project work");
    // Shift+Enter is a new line; Enter goes on.
    await message.pressSequentially("A design system");
    await message.press("Shift+Enter");
    await message.pressSequentially("for a bank.");
    await message.press("Enter");
    const name = t.getByRole("textbox", { name: "What’s your name?" });
    await expect(name).toBeFocused();
    await name.press("Enter");
    await expect(t.getByRole("alert")).toHaveText("Write your name.");
    await name.fill("Jane");
    await name.press("Enter");
    const email = t.getByRole("textbox", { name: "And your email, so I can reply?" });
    await expect(email).toBeFocused();
    await email.fill("jane@example");
    await email.press("Enter");
    await expect(t.getByRole("alert")).toHaveText("Write your full email address, so I can reply.");
    await email.fill("jane@example.org");
    await email.press("Enter");
    const review = t.getByRole("group", { name: /Send this to Tasos\?/ });
    await expect(review).toBeVisible();
    await expect(t.getByRole("log")).toContainText("A design system\nfor a bank.");
    expect(await axe(page)).toEqual([]);
    await page.keyboard.press("Enter");
    await expect(t.getByRole("log")).toContainText("Sent. Thanks, it’s in my inbox. I’ll reply soon.");
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({ topic: "project", other: "", message: "A design system\nfor a bank.", name: "Jane", email: "jane@example.org", website: "" });
    expect(Number(posts[0].elapsed)).toBeGreaterThan(0);
    // The prompt is back, empty, for whatever comes next; the answers are not kept for the next page or visit.
    await expect(prompt(page)).toBeFocused();
    await expect(prompt(page)).toHaveValue("");
    expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain("jane@example.org");
  });

  test("Esc goes back a step, keeping the answer; from the first question it stops, and nothing is sent", async ({ page }) => {
    const posts = await handler(page);
    await page.goto("/");
    await begin(page);
    const t = term(page);
    await page.keyboard.press("a");
    const message = t.getByRole("textbox", { name: "What would you like to say?" });
    await message.fill("Hello");
    await message.press("Escape");
    const topic = t.getByRole("group", { name: /What’s it about\?/ });
    await expect(topic.getByRole("radio", { name: "A role" })).toBeChecked();
    await expect(topic.getByRole("radio", { name: "A role" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(message).toHaveValue("Hello");
    await message.press("Escape");
    await page.keyboard.press("Escape");
    await expect(t.getByRole("log")).toContainText("Stopped. Nothing was sent.");
    await expect(prompt(page)).toBeFocused();
    expect(posts).toHaveLength(0);
  });

  test("Something else takes the visitor's own words", async ({ page }) => {
    const posts = await handler(page);
    await page.goto("/");
    await begin(page);
    const t = term(page);
    await page.keyboard.press("d");
    const own = t.getByRole("textbox", { name: "In your words" });
    await expect(own).toBeFocused();
    await own.press("Enter");
    await expect(t.getByRole("alert")).toHaveText("Say in a few words what it’s about.");
    await own.fill("A talk");
    await own.press("Enter");
    await t.getByRole("textbox", { name: "What would you like to say?" }).fill("At a meetup.");
    await page.keyboard.press("Enter");
    await t.getByRole("textbox", { name: "What’s your name?" }).fill("Ada");
    await page.keyboard.press("Enter");
    await t.getByRole("textbox", { name: "And your email, so I can reply?" }).fill("ada@lovelace.dev");
    await page.keyboard.press("Enter");
    await expect(t.getByRole("log")).toContainText("What’s it about? → Something else: A talk");
    await t.getByRole("group", { name: /Send this to Tasos\?/ }).getByRole("radio", { name: "Yes, send it" }).click();
    await expect(t.getByRole("log")).toContainText("Sent.");
    expect(posts[0]).toMatchObject({ topic: "other", other: "A talk", message: "At a meetup." });
  });

  test("a question it can't answer goes to Tasos as the message, from its name on", async ({ page }) => {
    const posts = await handler(page);
    await page.goto("/");
    await prompt(page).fill("Do you have a favourite bicycle?");
    await prompt(page).press("Enter");
    const t = term(page);
    await t.getByRole("button", { name: "Send this question to Tasos" }).click();
    const name = t.getByRole("textbox", { name: "What’s your name?" });
    await expect(name).toBeFocused();
    await expect(t).toContainText("3 of 4");
    await name.fill("Grace");
    await name.press("Enter");
    await t.getByRole("textbox", { name: "And your email, so I can reply?" }).fill("grace@navy.mil");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(t.getByRole("log")).toContainText("Sent.");
    expect(posts[0]).toMatchObject({ topic: "question", message: "Do you have a favourite bicycle?", name: "Grace" });
  });

  test("a question only Tasos can answer says so, and goes to him as the message", async ({ page }) => {
    const posts = await handler(page);
    await page.goto("/");
    await prompt(page).fill("Do you need visa sponsorship?");
    await prompt(page).press("Enter");
    const t = term(page);
    await expect(t.getByRole("log")).toContainText("That’s one I answer myself");
    await t.getByRole("button", { name: "Send this question to Tasos" }).click();
    const name = t.getByRole("textbox", { name: "What’s your name?" });
    await expect(name).toBeFocused();
    await name.fill("Grace");
    await name.press("Enter");
    await t.getByRole("textbox", { name: "And your email, so I can reply?" }).fill("grace@navy.mil");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(t.getByRole("log")).toContainText("Sent.");
    expect(posts[0]).toMatchObject({ topic: "question", message: "Do you need visa sponsorship?", name: "Grace" });
  });

  test("when sending fails it says so, keeps every answer, and Enter tries again", async ({ page }) => {
    await handler(page, false);
    await page.goto("/");
    await begin(page);
    const t = term(page);
    await page.keyboard.press("c");
    await t.getByRole("textbox", { name: "What would you like to say?" }).fill("Are you free in May?");
    await page.keyboard.press("Enter");
    await t.getByRole("textbox", { name: "What’s your name?" }).fill("Ada");
    await page.keyboard.press("Enter");
    await t.getByRole("textbox", { name: "And your email, so I can reply?" }).fill("ada@lovelace.dev");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(t.getByRole("alert")).toHaveText("It didn’t go through. Press Enter to try again, or message me on LinkedIn (opens in a new tab).");
    await expect(t.getByRole("alert").getByRole("link", { name: /LinkedIn/ })).toHaveAttribute("href", "https://www.linkedin.com/in/tasoskapa/");
    const posts = await handler(page, true);
    await t.getByRole("group", { name: /Send this to Tasos\?/ }).getByRole("radio", { name: "Yes, send it" }).focus();
    await page.keyboard.press("Enter");
    await expect(t.getByRole("log")).toContainText("Sent.");
    expect(posts[0]).toMatchObject({ topic: "question", message: "Are you free in May?", name: "Ada", email: "ada@lovelace.dev" });
  });
});

// Without JavaScript the terminal can't ask one question at a time: a plain form takes the prompt's place.
test.describe("the terminal's own commands", () => {
  test("clear empties the conversation, as a terminal's does, and keeps the greeting", async ({ page }) => {
    await page.goto("/");
    const win = page.locator("[data-window]");
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("whoami");
    await field.press("Enter");
    const log = win.getByRole("log");
    await expect(log).toContainText("A visitor, as far as I can tell.");
    await field.fill("clear");
    await field.press("Enter");
    await expect(win.getByText("A visitor, as far as I can tell.")).toHaveCount(0);
    await expect(win.getByText("whoami", { exact: true })).toHaveCount(0);
    await expect(win.locator("h1")).toBeVisible();
    await page.reload();
    await expect(win.locator("h1")).toBeVisible();
    await expect(win.getByText("A visitor, as far as I can tell.")).toHaveCount(0);
  });
});

test.describe("page titles", () => {
  for (const theme of ["light", "dark"]) {
    test(`a page's title is in the main colour, its prompt grey, as a project's is in its own, in ${theme} mode`, async ({ page }) => {
      // The owner: "the title should have our main color".
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      for (const path of ["/cv/", "/design-system/", "/word-ascii/"]) {
        await page.goto(path);
        const [title, prompt, main, muted] = await page.locator("main h1").first().evaluate((e) => {
          const probe = (v: string) => {
            const p = document.createElement("i");
            p.style.color = v;
            e.parentElement!.append(p);
            const c = getComputedStyle(p).color;
            p.remove();
            return c;
          };
          return [getComputedStyle(e).color, getComputedStyle(e, "::before").color, probe("var(--color-action)"), probe("var(--color-muted)")];
        });
        expect(title, path).toBe(main);
        expect(prompt, path).toBe(muted);
      }
    });
  }
});

test.describe("search and sharing", () => {
  // Every page the site is built with that search engines may list: all but those that ask not to be (the contact
  // page's answers, the not-found page, a project's kept build).
  const FOUND = readdirSync("out", { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith("index.html"))
    .filter((f) => !/<meta name="robots" content="[^"]*noindex/.test(readFileSync(`out/${f}`, "utf8")))
    .map((f) => `/${f.replace(/index\.html$/, "")}`)
    .sort();
  const at = (path: string) => `${site.url}${path}`;

  test("robots.txt lets every search engine in, and names the sitemap", async ({ request }) => {
    const r = await request.get("/robots.txt");
    expect(r.ok()).toBe(true);
    const text = await r.text();
    expect(text).toMatch(/^User-Agent: \*$/im);
    expect(text).toMatch(/^Allow: \/$/im);
    expect(text).not.toMatch(/^Disallow:/im);
    expect(text).toMatch(new RegExp(`^Sitemap: ${at("/sitemap.xml").replace(/\./g, "\\.")}$`, "im"));
  });

  test("the sitemap lists every page there is to find, each at its one address, and no other", async ({ request }) => {
    const r = await request.get("/sitemap.xml");
    expect(r.ok()).toBe(true);
    const listed = [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
    expect(FOUND).toEqual(expect.arrayContaining(["/", "/work/", "/cv/", "/design-system/", "/word-ascii/", "/work/voy/"]));
    expect(FOUND.length).toBe(5 + workList().length);
    expect(listed).toEqual(FOUND.map(at).sort());
  });

  test("every page names its one address, for search engines and for a shared link, and keeps the site's card", async ({ request }) => {
    for (const path of FOUND) {
      const head = (await (await request.get(path)).text()).split("</head>")[0];
      const tag = (re: RegExp) => head.match(re)?.[1];
      expect(tag(/<link rel="canonical" href="([^"]+)"/), path).toBe(at(path));
      expect(tag(/<meta property="og:url" content="([^"]+)"/), path).toBe(at(path));
      expect(tag(/<meta property="og:title" content="([^"]+)"/), path).toBe(tag(/<title>([^<]+)<\/title>/));
      expect(tag(/<meta property="og:description" content="([^"]+)"/), path).toBe(tag(/<meta name="description" content="([^"]+)"/));
      expect(tag(/<meta property="og:site_name" content="([^"]+)"/), path).toBe(site.name);
      expect(tag(/<meta property="og:image" content="([^"]+)"/), path).toBe(at("/og.png"));
      expect(tag(/<meta name="twitter:image" content="([^"]+)"/), path).toBe(at("/og.png"));
    }
  });
});

test.describe("the terminal view: the site's pages printed in the terminal", () => {
  // The owner: "load the project descriptions and everything in the terminal with links to work etc but keeping it
  // loaded on the background if the user wants to see the full project", and "print all at once".
  const voy = caseStudies.find((c) => c.slug === "voy")!;
  const prompt = (page: import("@playwright/test").Page) => page.locator("[data-window]").getByRole("textbox", { name: /Ask a question/ });
  const say = async (page: import("@playwright/test").Page, words: string) => {
    await prompt(page).fill(words);
    await prompt(page).press("Enter");
  };
  /** A colour as the browser gives it back, from a token's six-digit hex. */
  const rgbOf = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

  test("a project's name prints it whole in the terminal; the page behind stays, and the project's page loads quietly behind it", async ({ page }) => {
    const behind: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname.startsWith("/work/voy/") && r.resourceType() !== "document") behind.push(r.url());
    });
    await page.goto("/");
    await say(page, "voy");
    const printed = page.locator("[data-window] [data-printout='/work/voy/']");
    await expect(printed).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    // All at once: its title links its page, then every part of the study, in the page's words.
    await expect(printed.getByRole("link", { name: voy.title, exact: true })).toHaveAttribute("href", "/work/voy/");
    for (const h of ["The problem", "What I did", "How it works", "The proof", "See it"]) await expect(printed.getByText(h, { exact: true })).toBeVisible();
    await expect(printed).toContainText(voy.problem[0]);
    await expect(printed).toContainText(voy.proof[voy.proof.length - 1]);
    // Loaded behind it before anyone asks: opening it is then at once, and the conversation stays in the window.
    await expect.poll(() => behind.length, { timeout: 10_000 }).toBeGreaterThan(0);
    await printed.getByRole("link", { name: "The full page", exact: true }).click();
    await expect(page).toHaveURL(/\/work\/voy\/$/);
    await expect(page.locator("main h1")).toHaveText(voy.title);
    await expect(page.locator("[data-window] [data-printout='/work/voy/']")).toBeVisible();
  });

  test("open, go to or cd goes to the page, as before; a link's name opens in a new tab; asked as a question, it's the answer", async ({ page, context }) => {
    await context.route(/linkedin\.com/, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "" }));
    await page.goto("/");
    const log = page.locator("[data-window]").getByRole("log");
    await say(page, "go to the trainline page");
    await expect(page).toHaveURL(/\/work\/trainline\/$/);
    await say(page, "cd voy");
    await expect(page).toHaveURL(/\/work\/voy\/$/);
    await say(page, "open the work");
    await expect(page).toHaveURL(/\/work\/$/);
    await say(page, "open the style guide");
    await expect(page).toHaveURL(/\/design-system\/$/);
    const opened = context.waitForEvent("page");
    await say(page, "linkedin");
    expect((await opened).url()).toMatch(/linkedin\.com\/in\//);
    await expect(log).toContainText("Opening LinkedIn in a new tab.");
    await expect(log.getByRole("link", { name: "LinkedIn (opens in a new tab)" })).toHaveAttribute("target", "_blank");
    await say(page, "trainline?");
    await expect(log).toContainText("Trainline");
    await expect(page).toHaveURL(/\/design-system\/$/);
    await expect(log.locator("[data-printout]")).toHaveCount(0);
  });

  test("work prints the list as the home page has it, each type in its colour; picking a name prints that project", async ({ page }) => {
    await page.goto("/cv/");
    await say(page, "work");
    const list = page.locator("[data-window] [data-printout='/work/']");
    const items = list.locator("ol > li");
    await expect(items).toHaveCount(workList().length);
    const first = workList()[0];
    await expect(items.first()).toContainText(first.name);
    await expect(items.first()).toContainText(first.tags.join(", "));
    // The window is dark on the light page, so each type wears its dark shade, as the window's own colours do.
    const shown = await items.first().locator("[data-type]").evaluateAll((ts) => ts.map((t) => [t.getAttribute("data-type"), getComputedStyle(t).color]));
    expect(shown).toEqual(first.types.map((t) => [t, rgbOf(tokens.ansi[tokens.kind[t]].dark)]));
    await expect(page).toHaveURL(/\/cv\/$/);
    await items.first().getByRole("button", { name: first.name, exact: true }).click();
    await expect(page.locator(`[data-window] [data-printout='${first.href}']`)).toBeVisible();
    await expect(page.locator("[data-window]").getByRole("log").locator("[data-asked]").filter({ hasText: new RegExp(`^${first.name}$`) })).toHaveCount(1);
    await expect(page).toHaveURL(/\/cv\/$/);
  });

  test("a name picked from the keyboard prints its project, and the focus goes to the printout's title", async ({ page }) => {
    await page.goto("/");
    await say(page, "work");
    const second = workList()[1];
    const pick = page.locator("[data-window] [data-printout='/work/'] ol > li").nth(1).getByRole("button", { name: second.name, exact: true });
    await pick.focus();
    await page.keyboard.press("Enter");
    const printed = page.locator(`[data-window] [data-printout='${second.href}']`);
    await expect(printed.getByRole("link", { name: second.name, exact: true })).toBeFocused();
    await expect(page).toHaveURL(/\/$/);
  });

  test("cv prints the CV whole, each role in its colours; open the cv goes to its page", async ({ page }) => {
    await page.goto("/");
    await say(page, "cv");
    const printed = page.locator("[data-window] [data-printout='/cv/']");
    await expect(printed.getByRole("link", { name: cv.name, exact: true })).toHaveAttribute("href", "/cv/");
    for (const r of cv.experience) await expect(printed, r.id).toContainText(r.bullets[0]);
    await expect(printed).toContainText(cv.summary);
    await expect(page).toHaveURL(/\/$/);
    await say(page, "open the cv");
    await expect(page).toHaveURL(/\/cv\/$/);
  });

  test("a printout taller than the window shows from its first line, not its last", async ({ page }) => {
    await page.goto("/");
    await say(page, "voy");
    const win = page.locator("[data-window]");
    const printed = win.locator("[data-printout='/work/voy/']");
    await expect(printed).toBeVisible();
    const body = await win.locator("[data-body]").boundingBox();
    const tall = await printed.boundingBox();
    expect(tall!.height).toBeGreaterThan(body!.height);
    const title = await printed.getByRole("link", { name: voy.title, exact: true }).boundingBox();
    expect(title!.y).toBeGreaterThanOrEqual(body!.y - 1);
    expect(title!.y + title!.height).toBeLessThanOrEqual(body!.y + body!.height + 1);
  });

  test("a printout's code is in the window's own face, as its every word is", async ({ page }) => {
    await page.goto("/");
    await say(page, "style guide");
    const printed = page.locator("[data-window] [data-printout='/design-system/']");
    await expect(printed).toBeVisible();
    const [face, codes] = await printed.evaluate((p) => [
      getComputedStyle(p).fontFamily,
      [...new Set([...p.querySelectorAll("code")].map((c) => getComputedStyle(c).fontFamily))],
    ] as const);
    expect(codes.length).toBeGreaterThan(0);
    expect(codes).toEqual([face]);
  });

  test("screen readers hear a printout's title as it comes; its body waits in the log, to be read", async ({ page }) => {
    await page.goto("/");
    await say(page, "voy");
    const printed = page.locator("[data-window] [data-printout='/work/voy/']");
    const quiet = printed.locator("[aria-live='off']");
    await expect(quiet).toHaveCount(1);
    await expect(quiet).toContainText("The problem");
    await expect(quiet.getByRole("link", { name: voy.title, exact: true })).toHaveCount(0);
    await expect(printed.getByRole("link", { name: voy.title, exact: true })).toHaveCount(1);
  });

  test("the projects' words load only when a printout is asked for, not with every page", async ({ page }) => {
    const scripts: Promise<string>[] = [];
    page.on("response", (r) => {
      if (/\.js(\?|$)/.test(r.url())) scripts.push(r.text().catch(() => ""));
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const euroglass = projects.find((p) => p.slug === "euroglass")!;
    const sentence = euroglass.summary!.match(/[A-Za-z ,]{30,}/)![0];
    const has = async () => (await Promise.all(scripts)).some((t) => t.includes(sentence));
    expect(await has()).toBe(false);
    await say(page, "euroglass");
    await expect(page.locator("[data-window] [data-printout='/work/euroglass/']")).toContainText(euroglass.summary!);
    expect(await has()).toBe(true);
  });

  test("a printout comes back through a reload; one the site no longer prints shows its plain line and link, and nothing breaks", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await say(page, "voy");
    await expect(page.locator("[data-window] [data-printout='/work/voy/']")).toBeVisible();
    await page.reload();
    await expect(page.locator("[data-window] [data-printout='/work/voy/']")).toBeVisible();
    await page.evaluate(() =>
      sessionStorage.setItem(
        "terminal:turns",
        JSON.stringify([
          { id: 1, question: "gone", answer: "Gone, on its page.", links: [{ label: "Gone", href: "/work/gone/" }], ready: true, page: "/work/gone/" },
          { id: 2, question: "odd", answer: "An odd one.", ready: true, page: 42 },
        ]),
      ),
    );
    await page.reload();
    const log = page.locator("[data-window]").getByRole("log");
    await expect(log).toContainText("Gone, on its page.");
    await expect(log.getByRole("link", { name: "Gone" })).toHaveAttribute("href", "/work/gone/");
    await expect(log).toContainText("An odd one.");
    await expect(log.locator("[data-printout]")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("on a phone a printout fits the window: nothing in it scrolls sideways", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    await page.goto("/");
    const body = page.locator("[data-window] [data-body]");
    for (const [words, printed] of [["work", "/work/"], ["cv", "/cv/"], ["style guide", "/design-system/"], ["word ascii", "/word-ascii/"]]) {
      await say(page, words);
      await expect(page.locator(`[data-window] [data-printout='${printed}']`)).toBeVisible();
      expect(await body.evaluate((b) => b.scrollWidth - b.clientWidth), words).toBeLessThanOrEqual(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test("in full screen, a page opened from a link in a printout says where it opened, as a typed name does", async ({ page }) => {
    // Someone reading a whole case study is the likeliest to read it full screen, where the page changes unseen.
    await page.goto("/");
    const win = page.locator("[data-window]");
    const log = win.getByRole("log");
    await win.getByRole("button", { name: "Full screen", exact: true }).click();
    await say(page, "voy");
    await win.locator("[data-printout='/work/voy/']").getByRole("link", { name: "The full page", exact: true }).click();
    await expect(page).toHaveURL(/\/work\/voy\/$/);
    await expect(log).toContainText("Opened AI Code Components behind this window: Esc or the green light shows it.");
    await expect(win).toHaveAttribute("data-mode", "zoomed");
    // Docked, the page is there to see, so nothing more is said.
    await win.getByRole("button", { name: "Exit full screen", exact: true }).click();
    await say(page, "word ascii");
    await win.locator("[data-printout='/word-ascii/']").getByRole("link", { name: "Word-ASCII, a skill for Claude", exact: true }).click();
    await expect(page).toHaveURL(/\/word-ascii\/$/);
    await expect(log.locator("p", { hasText: /behind this window/ })).toHaveCount(1);
  });

  /** A page's own headings, as it shows them. */
  const headingsOf = async (page: import("@playwright/test").Page, path: string) => {
    await page.goto(path);
    return page.locator("main > section > h2").allTextContents();
  };

  test("style guide prints the style guide whole, under its page's own headings, while its page loads behind; open the style guide goes to it", async ({ page }) => {
    // The owner: "Same for everything if they can be loaded in the terminal".
    const h2s = await headingsOf(page, "/design-system/");
    expect(h2s.length).toBeGreaterThan(5);
    await page.goto("/");
    const behind: string[] = [];
    page.on("request", (r) => {
      const u = new URL(r.url());
      if (u.pathname.startsWith("/design-system/") && r.resourceType() !== "document") behind.push(u.pathname);
    });
    await say(page, "style guide");
    const printed = page.locator("[data-window] [data-printout='/design-system/']");
    await expect(printed).toBeVisible();
    await expect(printed.locator("[data-heading]")).toHaveText([...h2s, "See it"]);
    await expect(page).toHaveURL(/\/$/);
    await expect.poll(() => behind.length).toBeGreaterThan(0);
    // Claude Code's colours by name, each in the window's own shade of it: the dark one, on the light page.
    for (const [name, v] of Object.entries(tokens.ansi)) {
      const word = printed.locator(`[data-ansi='${name}']`);
      await expect(word).toHaveText(name);
      await expect(word).toHaveCSS("color", rgbOf(v.dark));
    }
    // A printout holds no ids: printed on its own page, it would repeat the page's.
    await expect(printed.locator("[id]")).toHaveCount(0);
    await say(page, "open the style guide");
    await expect(page).toHaveURL(/\/design-system\/$/);
  });

  test("word ascii prints the skill whole, under its page's own headings; its zip downloads from the terminal, and its files are plain links", async ({ page }) => {
    const h2s = await headingsOf(page, "/word-ascii/");
    await page.goto("/");
    const behind: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("__next")) behind.push(new URL(r.url()).pathname);
    });
    await say(page, "word ascii");
    const printed = page.locator("[data-window] [data-printout='/word-ascii/']");
    await expect(printed.locator("[data-heading]")).toHaveText([...h2s, "See it"]);
    const zip = printed.getByRole("link", { name: /^Download word-ascii\.zip/ });
    await expect(zip).toHaveAttribute("href", "/downloads/word-ascii.zip");
    await expect(zip).toHaveAttribute("download", "");
    const download = page.waitForEvent("download");
    await zip.click();
    expect((await download).suggestedFilename()).toBe("word-ascii.zip");
    // A file is a plain link: nothing loads behind for it, as for a page.
    await page.waitForTimeout(500);
    expect(behind.filter((p) => /downloads|\.png/.test(p))).toEqual([]);
    await expect(page).toHaveURL(/\/$/);
  });

  test("cv prints its PDF to download straight after the summary, and it downloads from the terminal as the CV's file", async ({ page }) => {
    // The owner: "CV printout < no do it and user can download it".
    await page.goto("/");
    await say(page, "cv");
    const printed = page.locator("[data-window] [data-printout='/cv/']");
    const pdf = printed.getByRole("link", { name: /^Download the CV \(PDF, \d+ KB\)$/ });
    await expect(pdf).toHaveAttribute("href", "/downloads/tasos-koutsofavas-cv.pdf");
    await expect(pdf).toHaveAttribute("download", "");
    const download = page.waitForEvent("download");
    await pdf.click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("tasos-koutsofavas-cv.pdf");
    expect(readFileSync(await file.path()).subarray(0, 5).toString("latin1")).toBe("%PDF-");
    await expect(page).toHaveURL(/\/$/);
  });

  test("the CV page offers its PDF too; printed, the page is the CV alone, experience first; and its PDF is the page as it is now", async ({ page }) => {
    await page.goto("/cv/");
    const pdf = page.locator("main [data-pdf]");
    await expect(pdf).toHaveAttribute("href", "/downloads/tasos-koutsofavas-cv.pdf");
    await expect(pdf).toHaveAttribute("download", "");
    await expect(pdf).toHaveText(/^Download the CV \(PDF, \d+ KB\)$/);
    // The PDF is this page printed (scripts/cv-pdf.mjs). Its words are the page's: when they change, it is made again.
    const words = await page.locator("main").evaluate(cvWords);
    expect(fingerprint(words), "The CV page has changed since its PDF was made: npm run build, then npm run cv:pdf, and commit both files").toBe(cvPdfMade.words);
    await page.emulateMedia({ media: "print" });
    for (const chrome of ["[data-navbar]", "[data-window]", "body > footer", "main [data-pdf]", ".skip-link"])
      await expect(page.locator(chrome).first(), chrome).toBeHidden();
    const top = async (name: string) => (await page.getByRole("heading", { name, exact: true }).boundingBox())!.y;
    expect(await top("Experience")).toBeLessThan(await top("Skills"));
  });

  test("printed in dark mode, a page is dark words on white paper; a dark sample in it prints as it is", async ({ page }) => {
    // The site can be read dark, but paper is white: printed, the page takes the light face (src/tokens/tokens.ts).
    await page.goto("/cv/");
    await page.emulateMedia({ media: "print" });
    const colours = () =>
      page.evaluate(() => ["main h1", "main h2", "main h3", "main p", "main a", "main li"].map((s) => getComputedStyle(document.querySelector(s)!).color));
    const light = await colours();
    await page.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe("light");
    expect(await colours()).toEqual(light);
    for (const c of light) expect(contrast(c, "rgb(255, 255, 255)"), c).toBeGreaterThanOrEqual(4.5);
    // The style guide's dark sample is a dark surface wherever it is shown, on paper too: its ground prints with it.
    await page.goto("/design-system/");
    await page.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    expect(await page.locator("main .on-dark").first().evaluate((el) => getComputedStyle(el).printColorAdjust)).toBe("exact");
  });
});

test.describe("the work page", () => {
  // The owner: the nav's Work and a typed work, both to the home page's #work, sometimes did nothing. In Chrome a
  // scroll still gliding when the link was followed carried the page back off the work, and with the work already in
  // view the jump showed nothing at all. So the work has a page of its own, /work/: going to a page is a move nothing
  // undoes, and Work marks it.
  const nav = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Main" });
  const top = (page: import("@playwright/test").Page) => page.evaluate(() => Math.round(scrollY));
  // Polled: a link in the terminal's answer loads the page anew, and its address changes before the page's first
  // script has run, which sets the view before anything is drawn.
  const cardsShown = async (page: import("@playwright/test").Page) => {
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.workView)).toBe("cards");
    await expect(page.locator("#work").getByRole("button", { name: "Cards" })).toHaveAttribute("aria-pressed", "true");
  };

  test("Work in the nav opens the work page from any page, part way down too: its own address, at its top, on the cards, marked as where you are", async ({ page }) => {
    for (const from of ["/", "/cv/", "/work/voy/", "/design-system/"]) {
      await page.goto(from);
      await page.evaluate(() => window.scrollTo(0, 700));
      await nav(page).getByRole("link", { name: "Work", exact: true }).click();
      await expect(page, from).toHaveURL(/\/work\/$/);
      await expect.poll(() => top(page), from).toBe(0);
      await cardsShown(page);
      await expect(nav(page).getByRole("link", { name: "Work", exact: true })).toHaveAttribute("aria-current", "page");
      await expect(page.locator("[data-window] [data-title]")).toContainText("Tasos — Work");
      await expect(page).toHaveTitle(/^Work · /);
    }
    // Back is the page you came from, as it was: the home page's work on its list.
    await page.goto("/");
    await nav(page).getByRole("link", { name: "Work", exact: true }).click();
    await expect(page).toHaveURL(/\/work\/$/);
    await page.goBack();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/");
    expect(await page.evaluate(() => document.documentElement.dataset.workView)).toBe("list");
  });

  test("Work still opens the work page when it is clicked as a scroll up with the wheel comes to rest, and the page stays there", async ({ page }) => {
    // The owner's case, in Chrome: the jump to #work, made while the wheel's scroll still ran, was carried back up.
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 900));
    await page.mouse.move(720, 450);
    for (let i = 0; i < 12; i++) {
      await page.mouse.wheel(0, -900);
      await page.waitForTimeout(60);
    }
    await nav(page).getByRole("link", { name: "Work", exact: true }).click();
    await expect(page).toHaveURL(/\/work\/$/);
    await cardsShown(page);
    await page.waitForTimeout(1000);
    expect(await top(page)).toBe(0);
    await expect(page.locator("#work li").first()).toBeInViewport();
  });

  test("open the work, or cd work, opens the work page; typed on the work page part way down, it takes you to its top", async ({ page }) => {
    for (const words of ["open the work", "cd work"]) {
      await page.goto("/cv/");
      const field = page.locator("[data-window]").getByRole("textbox", { name: /Ask a question/ });
      await field.fill(words);
      await field.press("Enter");
      await expect(page, words).toHaveURL(/\/work\/$/);
      await cardsShown(page);
    }
    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect.poll(() => top(page)).toBeGreaterThan(600);
    const field = page.locator("[data-window]").getByRole("textbox", { name: /Ask a question/ });
    await field.fill("open the work");
    await field.press("Enter");
    await expect.poll(() => top(page)).toBe(0);
    await expect(page).toHaveURL(/\/work\/$/);
  });

  test("the terminal's answer about the work links the work page", async ({ page }) => {
    await page.goto("/");
    const win = page.locator("[data-window]");
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("case studies");
    await field.press("Enter");
    await win.getByRole("log").getByRole("link", { name: "The work" }).click();
    await expect(page).toHaveURL(/\/work\/$/);
    await cardsShown(page);
  });

  test("an old link to the home page's work, /#work, still opens the home page at its work", async ({ page }) => {
    await page.goto("/#work");
    await expect.poll(() => page.locator("#work").evaluate((w) => Math.round(w.getBoundingClientRect().top))).toBe(0);
    await expect(nav(page).getByRole("link", { name: "Tasos:" })).toHaveAttribute("aria-current", "page");
  });
});

test.describe("a link to the page you're on", () => {
  // The owner typed home page on the home page and nothing happened; so with the nav's name there, CV on the CV and
  // System on the style guide, from part way down. Next.js ignores a link to the address the page is already at, so
  // these take you to the page's top themselves, as a link to the work takes you to the work.
  const down = async (page: import("@playwright/test").Page) => {
    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBeGreaterThan(600);
  };
  const top = (page: import("@playwright/test").Page) => page.evaluate(() => Math.round(scrollY));

  for (const [path, name] of [["/", "Tasos:"], ["/work/", "Work"], ["/cv/", "CV"], ["/design-system/", "System"]] as const) {
    test(`${name} in the nav, on ${path} part way down, takes you to its top`, async ({ page }) => {
      await page.goto(path);
      await down(page);
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true }).click();
      await expect.poll(() => top(page)).toBe(0);
      expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe(path);
    });
  }

  for (const [path, words] of [["/", "home page"], ["/work/", "open the work"], ["/cv/", "open the cv"], ["/work/voy/", "open voy"]] as const) {
    test(`typing ${words} on ${path} part way down takes you to its top`, async ({ page }) => {
      await page.goto(path);
      await down(page);
      const field = page.locator("[data-window]").getByRole("textbox", { name: /Ask a question/ });
      await field.fill(words);
      await field.press("Enter");
      await expect.poll(() => top(page)).toBe(0);
      expect(new URL(page.url()).pathname).toBe(path);
    });
  }

  test("the footer's Word-ASCII skill, on that page, and the terminal's AI-first Design Engineer, on the CV, take you to the top", async ({ page }) => {
    await page.goto("/word-ascii/");
    await down(page);
    await page.locator("footer").getByRole("link", { name: "Word-ASCII skill" }).click();
    await expect.poll(() => top(page)).toBe(0);
    await page.goto("/cv/");
    await down(page);
    await page.locator("[data-window]").getByRole("link", { name: "AI-first Design Engineer" }).click();
    await expect.poll(() => top(page)).toBe(0);
  });
});

test.describe("the written answers load as a visitor comes to type, not with every page", () => {
  // The terminal is on every page and its written answers are most of its weight, so they come once the prompt is
  // focused or the page is idle. A command, a page or a link out is known without them, and never waits for them.
  const MARK = "Not a live AI"; // a line only the written answers hold
  const prompt = (page: import("@playwright/test").Page) => page.locator("[data-window]").getByRole("textbox", { name: /Ask a question/ });
  /** Holds back the script that carries the written answers until the returned function is called, or for good. */
  async function holdAnswers(page: import("@playwright/test").Page) {
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    await page.route(/\/_next\/static\/chunks\/[^/]+\.js$/, async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (body.includes(MARK)) await held;
      await route.fulfill({ response, body });
    });
    return release;
  }

  test("a page's first scripts don't carry them: they come once the prompt is focused", async ({ page }) => {
    const came: string[] = [];
    page.on("response", async (r) => {
      if (r.request().resourceType() === "script" && (await r.text().catch(() => "")).includes(MARK)) came.push(r.url());
    });
    await page.goto("/");
    const html = await (await page.request.get("/")).text();
    const first = [...new Set(html.match(/\/_next\/static\/chunks\/[^"'\s\\]+\.js/g) ?? [])];
    expect(first.length).toBeGreaterThan(0);
    for (const src of first) expect((await (await page.request.get(src)).text()).includes(MARK), src).toBe(false);
    await prompt(page).focus();
    await expect.poll(() => came.length, { timeout: 10_000 }).toBeGreaterThan(0);
  });

  test("a question sent the moment a page loads is answered: it thinks until they come", async ({ page }) => {
    const release = await holdAnswers(page);
    await page.goto("/");
    await prompt(page).fill("who are you?");
    await prompt(page).press("Enter");
    const log = page.locator("[data-window]").getByRole("log");
    await expect(log).toContainText("who are you?");
    await expect(log.locator("[data-part='thinking']")).toBeVisible();
    release();
    await expect(log).toContainText(/I.m Tasos, an AI-first Design Engineer/, { timeout: 10_000 });
  });

  test("a link out typed the moment a page loads opens in a new tab without them, and the reply links it", async ({ page, context }) => {
    await context.route(/linkedin\.com/, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "" }));
    await holdAnswers(page);
    await page.goto("/");
    const opened = context.waitForEvent("page");
    await prompt(page).fill("linkedin");
    await prompt(page).press("Enter");
    expect((await opened).url()).toMatch(/linkedin\.com\/in\//);
    const log = page.locator("[data-window]").getByRole("log");
    await expect(log).toContainText("Opening LinkedIn in a new tab.");
    await expect(log.getByRole("link", { name: "LinkedIn (opens in a new tab)" })).toHaveAttribute("target", "_blank");
  });

  test("when they can't load, the reply says so and the question can still go to Tasos", async ({ page }) => {
    await page.route(/\/_next\/static\/chunks\/[^/]+\.js$/, async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (body.includes(MARK)) return route.abort();
      await route.fulfill({ response, body });
    });
    await page.goto("/");
    await prompt(page).fill("who are you?");
    await prompt(page).press("Enter");
    const log = page.locator("[data-window]").getByRole("log");
    await expect(log).toContainText("My answers didn’t load", { timeout: 10_000 });
    await expect(log).not.toContainText("I don’t have a written answer");
    await expect(log.getByRole("button", { name: "Send this question to Tasos" })).toBeVisible();
  });

  test("when they stall, the reply doesn't think for ever: it says so within seconds", async ({ page }) => {
    await holdAnswers(page);
    await page.goto("/");
    await prompt(page).fill("who are you?");
    await prompt(page).press("Enter");
    const log = page.locator("[data-window]").getByRole("log");
    await expect(log).toContainText("My answers didn’t load", { timeout: 15_000 });
    await expect(log.getByRole("button", { name: "Send this question to Tasos" })).toBeVisible();
  });
});

test.describe("the terminal's questions without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("are one plain form that posts to the handler, which answers with the sent page", async ({ page }) => {
    const posts: Record<string, string>[] = [];
    await page.route("**/api/contact.php", async (route) => {
      posts.push(Object.fromEntries(new URLSearchParams(route.request().postData() ?? "")));
      await route.fulfill({ status: 303, headers: { Location: "/contact/sent/" } });
    });
    await page.goto("/");
    const contact = page.locator("[data-window] #contact");
    // In the prompt's place: the prompt and its tip, which can't answer without JavaScript, give way.
    await expect(page.locator("[data-window] form[role='search']")).toBeHidden();
    await expect(contact).toContainText("Without JavaScript I can’t answer here, but you can still send me a message.");
    for (const field of ["Your message", "Your name", "Your email", "In your words"]) await expect(contact.getByRole("textbox", { name: field })).toBeVisible();
    await contact.getByRole("radio", { name: "Project work" }).check();
    await contact.getByRole("textbox", { name: "Your message" }).fill("A Next.js site.");
    await contact.getByRole("textbox", { name: "Your name" }).fill("Ada");
    await contact.getByRole("textbox", { name: "Your email" }).fill("ada@lovelace.dev");
    await contact.getByRole("button", { name: "Send" }).click();
    await expect(page).toHaveURL(/\/contact\/sent\/$/);
    await expect(page.getByText("Thanks, it’s in my inbox. I’ll reply soon.")).toBeVisible();
    expect(posts[0]).toMatchObject({ topic: "project", message: "A Next.js site.", name: "Ada", email: "ada@lovelace.dev", website: "" });
    expect(posts[0].elapsed).toBeUndefined();
  });

  test("the didn't-go-through page offers the form again and LinkedIn", async ({ page }) => {
    await page.goto("/contact/failed/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("It didn’t go through");
    await expect(page.locator("main").getByRole("link", { name: /LinkedIn/ })).toHaveAttribute("href", "https://www.linkedin.com/in/tasoskapa/");
    await expect(page.locator("main").getByRole("link", { name: "Try again" })).toHaveAttribute("href", "#contact");
  });
});

// The owner (18 Dec): "the site starts in light mode including the main projects section, the nav mode button switches
// the site overall including the main". One colour throughout: no dark pane under the light hero, no dark band, no dark
// footer.
test.describe("the site in one colour: light from the start, and the moon turns it all", () => {
  const ground = (page: import("@playwright/test").Page, sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  const axe = (page: import("@playwright/test").Page, sel?: string) => {
    const a = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]);
    return (sel ? a.include(sel) : a).analyze().then((r) => r.violations.map((v) => v.id));
  };
  const moon = (page: import("@playwright/test").Page) => page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" });

  for (const view of ["cards", "list"] as const)
    test(`it starts light, the work as ${view} included, and the moon turns it all dark, the work and the footer with it`, async ({ page }) => {
      await choose(page, view);
      await page.goto("/");
      for (const [theme, paper, ink] of [["light", "rgb(255, 255, 255)", "rgb(0, 0, 0)"], ["dark", "rgb(24, 24, 24)", "rgb(228, 228, 228)"]] as const) {
        if (theme === "dark") await moon(page).click();
        expect(await ground(page, "body"), theme).toBe(paper);
        // The work paints the page's own ground, solid, as it comes up over the hero; the footer shows the page's through.
        expect(await ground(page, "#work"), theme).toBe(paper);
        expect(await ground(page, "footer"), theme).toBe("rgba(0, 0, 0, 0)");
        expect(await page.locator("#work li a").first().evaluate((a) => getComputedStyle(a).color), theme).toBe(ink);
        expect(await axe(page, "#work"), theme).toEqual([]);
      }
    });

  test("a project's band is the page's own too, light and dark, and its page passes its checks in both", async ({ page }) => {
    await page.goto("/work/euroglass/");
    expect(await ground(page, "[data-band]")).toBe("rgba(0, 0, 0, 0)");
    expect(await axe(page)).toEqual([]);
    await moon(page).click();
    expect(await ground(page, "body")).toBe("rgb(24, 24, 24)");
    expect(await ground(page, "[data-band]")).toBe("rgba(0, 0, 0, 0)");
    expect(await axe(page)).toEqual([]);
  });

  test("a rule in the ink marks where the hero ends, edge to edge, as the title bar's own rule marks where the page begins", async ({ page }) => {
    await page.goto("/");
    const edge = () =>
      page.locator("#work").evaluate((w) => {
        const c = getComputedStyle(w);
        return { style: c.borderTopStyle, width: c.borderTopWidth, colour: c.borderTopColor, across: Math.round(w.getBoundingClientRect().width) };
      });
    const pane = await page.locator("main").evaluate((m) => Math.round(m.getBoundingClientRect().width));
    for (const theme of ["light", "dark"]) {
      if (theme === "dark") await moon(page).click();
      const ink = await page.evaluate(() => getComputedStyle(document.body).color);
      expect(await edge(), theme).toEqual({ style: "solid", width: "1px", colour: ink, across: pane });
    }
  });

  test("the list draws a dashed line between its projects, halfway through the blank line around each; the cards need none", async ({ page }) => {
    await choose(page, "list");
    await page.goto("/");
    const items = page.locator("#work li");
    expect(await items.nth(0).evaluate((li) => getComputedStyle(li).borderTopStyle)).toBe("none");
    expect(await items.nth(1).evaluate((li) => getComputedStyle(li).borderTopStyle)).toBe("dashed");
    // The items meet, each padded half a line, so the rule sits halfway through the blank line between two projects.
    const [a, b] = [await items.nth(0).boundingBox(), await items.nth(1).boundingBox()];
    expect(Math.round(b!.y - (a!.y + a!.height))).toBe(0);
    expect(await items.nth(1).evaluate((li) => getComputedStyle(li).paddingTop)).toBe("11px");
    // Each number keeps to its name's line, 2px above it, as before the rules.
    for (const i of [0, 1, 2]) {
      const [number, name] = [await items.nth(i).locator("[data-number]").boundingBox(), await items.nth(i).getByRole("link").first().boundingBox()];
      expect(Math.abs(number!.y - name!.y + 2), `item ${i}`).toBeLessThanOrEqual(0.5);
    }
    // The rule is the ink at a quarter, light on the dark page as it is dark on the light one.
    const rule = () => items.nth(1).evaluate((li) => getComputedStyle(li).borderTopColor);
    expect(await rule()).toBe("rgba(0, 0, 0, 0.25)");
    await moon(page).click();
    expect(await rule()).toBe("rgba(228, 228, 228, 0.25)");
    expect(await axe(page, "#work")).toEqual([]);
    // As cards, each project is a box of its own, its border whole on every side: no dashed rule between them.
    await page.evaluate(() => (document.documentElement.dataset.workView = "cards"));
    expect(await items.nth(1).evaluate((li) => [getComputedStyle(li).borderTopStyle, getComputedStyle(li).borderBottomStyle])).toEqual(["solid", "solid"]);
  });
});

test.describe("the circle in the terminal: the terminal agrees with the site, or is its opposite", () => {
  const ground = (page: import("@playwright/test").Page, sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  // Filled whole, the circle; half filled, its half: the circle's own look for each.
  const drawn = (circle: import("@playwright/test").Locator) =>
    circle.locator("svg").evaluate((svg) => (getComputedStyle(svg.querySelector("path")!).display === "none" && getComputedStyle(svg.querySelector("circle")!).fill !== "none" ? "full" : "half"));

  test("the circle turns the terminal only: half, it is the site's opposite; full, it agrees; and it keeps the choice", async ({ page }) => {
    await page.goto("/");
    const circle = page.locator("[data-window]").getByRole("switch", { name: "Terminal matches the site" });
    await expect(circle).toHaveAttribute("aria-checked", "false");
    expect(await drawn(circle)).toBe("half");
    expect((await circle.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    // Half: a dark terminal on the light page, the work under the hero light with it.
    expect(await ground(page, "[data-window]")).toBe("rgb(30, 30, 30)");
    expect(await ground(page, "body")).toBe("rgb(255, 255, 255)");
    expect(await ground(page, "#work")).toBe("rgb(255, 255, 255)");
    const footer = await ground(page, "footer");
    await circle.focus();
    await page.keyboard.press("Space");
    await expect(circle).toHaveAttribute("aria-checked", "true");
    expect(await drawn(circle)).toBe("full");
    // Full: the terminal agrees with the light page, and only the terminal turns: the page, the work and the footer
    // keep their colours.
    expect(await ground(page, "[data-window]")).toBe("rgb(255, 255, 255)");
    expect(await ground(page, "body")).toBe("rgb(255, 255, 255)");
    expect(await ground(page, "#work")).toBe("rgb(255, 255, 255)");
    expect(await ground(page, "footer")).toBe(footer);
    await expect(page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" })).toHaveAttribute("aria-checked", "false");
    expect(await new AxeBuilder({ page }).include("[data-window]").analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    // Kept: after a reload, and on the next page, whose band is the page's own.
    await page.reload();
    await expect(circle).toHaveAttribute("aria-checked", "true");
    expect(await ground(page, "[data-window]")).toBe("rgb(255, 255, 255)");
    await page.goto("/work/euroglass/");
    expect(await ground(page, "[data-window]")).toBe("rgb(255, 255, 255)");
    expect(await ground(page, "[data-band]")).toBe("rgba(0, 0, 0, 0)");
    // And half again: the light page's opposite.
    await circle.click();
    expect(await drawn(circle)).toBe("half");
    expect(await ground(page, "[data-window]")).toBe("rgb(30, 30, 30)");
  });

  test("the nav's moon turns the whole site and the terminal with it, agreeing or not as the circle says", async ({ page }) => {
    await page.goto("/");
    const moon = page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" });
    const circle = page.locator("[data-window]").getByRole("switch", { name: "Terminal matches the site" });
    // Half: the moon turns the page dark and the terminal white, its opposite.
    await moon.click();
    expect(await ground(page, "body")).toBe("rgb(24, 24, 24)");
    expect(await ground(page, "#work")).toBe("rgb(24, 24, 24)");
    expect(await ground(page, "[data-window]")).toBe("rgb(255, 255, 255)");
    // Full: the terminal alone turns, to agree with the dark page.
    await circle.click();
    expect(await ground(page, "[data-window]")).toBe("rgb(30, 30, 30)");
    expect(await ground(page, "body")).toBe("rgb(24, 24, 24)");
    expect(await ground(page, "#work")).toBe("rgb(24, 24, 24)");
    // The moon turns everything, and the terminal goes on agreeing: white on the light page.
    await moon.click();
    expect(await ground(page, "body")).toBe("rgb(255, 255, 255)");
    expect(await ground(page, "[data-window]")).toBe("rgb(255, 255, 255)");
    await expect(circle).toHaveAttribute("aria-checked", "true");
    // As it does after a reload.
    await page.reload();
    expect(await ground(page, "[data-window]")).toBe("rgb(255, 255, 255)");
    await moon.click();
    expect(await ground(page, "body")).toBe("rgb(24, 24, 24)");
    expect(await ground(page, "[data-window]")).toBe("rgb(30, 30, 30)");
  });

  test("on a phone the circle is in the terminal's title bar too, and the footer holds no switch", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/");
    await expect(page.locator("footer").getByRole("switch")).toHaveCount(0);
    const circle = page.locator("[data-window]").getByRole("switch", { name: "Terminal matches the site" });
    await expect(circle).toBeVisible();
    const footer = await ground(page, "footer");
    await circle.click();
    expect(await ground(page, "[data-window]")).toBe("rgb(255, 255, 255)");
    expect(await ground(page, "footer")).toBe(footer);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test("the window sits above everything, so at the end of a page the footer's links can scroll clear of it", async ({ page }) => {
    const covered = () =>
      page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
        const w = document.querySelector("[data-window]") as HTMLElement;
        const r = w.getBoundingClientRect();
        return [...document.querySelectorAll("footer a, footer button")]
          .map((a) => [a.textContent!.trim(), a.getBoundingClientRect()] as const)
          .filter(([, b]) => b.width > 0 && !w.hidden && b.bottom > r.top && b.top < r.bottom && b.right > r.left && b.left < r.right)
          .map(([text]) => text);
      });
    for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [375, 800]] as const) {
      await page.setViewportSize({ width, height });
      for (const path of ["/", "/cv/"]) {
        await page.goto(path);
        await expect.poll(covered, `${width} ${path}`).toEqual([]);
      }
    }
    // Closed, it needs no room: the footer ends as it always did.
    await page.locator("[data-window]").getByRole("button", { name: "Close" }).click();
    expect(await page.locator("footer").evaluate((f) => getComputedStyle(f).paddingBottom)).toBe("64px");
  });

  test("the nav holds the moon and the terminal the circle, in its title bar's far corner; the window turns with the page", async ({ page }) => {
    // A visitor who turned the window with its old moon gets the window the page gives it.
    await page.addInitScript(() => localStorage.setItem("terminal", "turned"));
    await page.goto("/");
    const nav = page.locator("[data-navbar]");
    const win = page.locator("[data-window]");
    await expect(nav.getByRole("switch")).toHaveCount(1);
    await expect(nav.getByRole("switch", { name: "Dark mode" })).toBeVisible();
    await expect(win.getByRole("switch")).toHaveCount(1);
    const circle = win.getByRole("switch", { name: "Terminal matches the site" });
    const [bar, box] = [await win.locator("[data-bar]").boundingBox(), await circle.boundingBox()];
    expect(bar!.x + bar!.width - (box!.x + box!.width)).toBeLessThanOrEqual(16);
    expect(box!.height).toBeGreaterThanOrEqual(24);
    // Dark on the light page; the site's moon turns it white.
    expect(await ground(page, "[data-window]")).toBe("rgb(30, 30, 30)");
    await nav.getByRole("switch", { name: "Dark mode" }).click();
    expect(await ground(page, "[data-window]")).toBe("rgb(255, 255, 255)");
    // The circle, from the keyboard: the terminal agrees with the dark page, and the window doesn't move.
    const before = (await win.boundingBox())!;
    await circle.focus();
    await page.keyboard.press("Space");
    await expect(circle).toHaveAttribute("aria-checked", "true");
    expect(await ground(page, "[data-window]")).toBe("rgb(30, 30, 30)");
    expect((await win.boundingBox())!.x).toBe(before.x);
    expect(await drawn(circle)).toBe("full");
    expect(await new AxeBuilder({ page }).include("[data-window]").analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
  });
});

test.describe("the terminal on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("typing doesn't zoom the page: the field is set at 16px and drawn in the window's own 12/18 lines", async ({ page }) => {
    await page.goto("/");
    const field = page.locator("[data-window] textarea");
    // A phone zooms the page into any field set under 16px.
    expect(await field.evaluate((f) => parseFloat(getComputedStyle(f).fontSize))).toBeGreaterThanOrEqual(16);
    // Drawn at the window's size: whole 18px lines, filling its place, with the prompt's rules 14px around them.
    const drawn = () =>
      page.locator("[data-window] form").evaluate((form) => {
        const f = form.querySelector("textarea")!;
        const [d, place, row] = [f.getBoundingClientRect(), f.parentElement!.getBoundingClientRect(), form.getBoundingClientRect()];
        return { lines: d.height / 18, width: Math.abs(Math.round(d.width - place.width)), around: Math.round(row.height - d.height) };
      });
    expect(await drawn()).toEqual({ lines: 2, width: 0, around: 14 });
    // It grows as it does everywhere, a window line at a time.
    await field.fill("what did you build at voy, and how did the marketing team come to build its own pages without a developer");
    const grown = await drawn();
    expect(grown.lines).toBeGreaterThan(2);
    expect(Number.isInteger(grown.lines), JSON.stringify(grown)).toBe(true);
    expect(grown).toMatchObject({ width: 0, around: 14 });
  });

  test("its questions for a message don't zoom the page either: each answer is set at 16px and drawn in 18px lines", async ({ page }) => {
    await page.goto("/");
    const win = page.locator("[data-window]");
    await win.locator("textarea").fill("message");
    await win.locator("textarea").press("Enter");
    await page.keyboard.press("b");
    for (const [name, lines, answer] of [
      ["What would you like to say?", 2, "A design system for a bank."],
      ["What’s your name?", 1, "Ada"],
      ["And your email, so I can reply?", 1, "ada@lovelace.dev"],
    ] as const) {
      const field = win.getByRole("textbox", { name });
      await expect(field).toBeFocused();
      const drawn = await field.evaluate((f) => {
        const [d, place] = [f.getBoundingClientRect(), f.parentElement!.getBoundingClientRect()];
        return { size: parseFloat(getComputedStyle(f).fontSize), lines: Math.round((d.height / 18) * 100) / 100, width: Math.abs(Math.round(d.width - place.width)), place: Math.round(place.height - d.height) };
      });
      expect(drawn.size, name).toBeGreaterThanOrEqual(16);
      expect({ lines: drawn.lines, width: drawn.width, place: drawn.place }, name).toEqual({ lines, width: 0, place: 0 });
      await field.fill(answer);
      await field.press("Enter");
    }
    // No keys on a touch screen: Back and Stop are the moves, each a finger high.
    const review = win.getByRole("group", { name: /Send this to Tasos\?/ });
    await expect(review).toBeVisible();
    for (const move of ["Back", "Stop"]) expect((await win.getByRole("button", { name: move }).boundingBox())!.height, move).toBeGreaterThanOrEqual(44);
    await expect(win.getByText("Esc to go back")).toBeHidden();
  });
});

test.describe("the terminal's plain form on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, javaScriptEnabled: false });

  test("typing doesn't zoom the page: every field is set at 16px and drawn in the window's own 12/18 lines", async ({ page }) => {
    await page.goto("/");
    const contact = page.locator("[data-window] #contact");
    for (const [name, lines] of [["In your words", 1], ["Your message", 4], ["Your name", 1], ["Your email", 1]] as const) {
      const drawn = await contact.getByRole("textbox", { name }).evaluate((f) => {
        // Its place is the underlined line it sits in: the place's inside, the underline aside.
        const [d, place] = [f.getBoundingClientRect(), f.parentElement!];
        return { size: parseFloat(getComputedStyle(f).fontSize), lines: Math.round((d.height / 18) * 100) / 100, width: Math.abs(Math.round(d.width - place.clientWidth)), place: Math.round(place.clientHeight - d.height) };
      });
      // A phone zooms the page into any field set under 16px; drawn, each fills its place, in whole 18px lines.
      expect(drawn.size, name).toBeGreaterThanOrEqual(16);
      expect({ lines: drawn.lines, width: drawn.width, place: drawn.place }, name).toEqual({ lines, width: 0, place: 0 });
    }
  });
});

test.describe("light and dark", () => {
  const paper = (page: import("@playwright/test").Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  test("the site starts light, even when the computer is set to dark: only its own switch changes that", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.dataset.theme ?? "")).not.toBe("dark");
    expect(await paper(page)).toBe("rgb(255, 255, 255)");
    await expect(page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" })).toHaveAttribute("aria-checked", "false");
  });

  test("the switch in the title bar turns dark mode on and off, and the choice stays from page to page and through a reload", async ({ page }) => {
    await page.goto("/");
    const dark = page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" });
    await expect(dark).toHaveAttribute("aria-checked", "false");
    expect(await paper(page)).toBe("rgb(255, 255, 255)");
    await dark.click();
    await expect(dark).toHaveAttribute("aria-checked", "true");
    await expect.poll(() => paper(page)).toBe("rgb(24, 24, 24)");
    await page.locator("[data-navbar]").getByRole("link", { name: "CV" }).click();
    await expect(page).toHaveURL(/\/cv\/$/);
    await expect.poll(() => paper(page)).toBe("rgb(24, 24, 24)");
    // Dark from the first paint: the choice is applied as the page is read, before any of its scripts run.
    await page.reload({ waitUntil: "domcontentloaded" });
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
    await expect(dark).toHaveAttribute("aria-checked", "true");
    await dark.click();
    await expect.poll(() => paper(page)).toBe("rgb(255, 255, 255)");
    await page.reload();
    expect(await paper(page)).toBe("rgb(255, 255, 255)");
    await expect(dark).toHaveAttribute("aria-checked", "false");
  });

  test("the switch is labelled, at least 24px to hit, works from the keyboard, and fits the smallest phones", async ({ page }) => {
    await page.goto("/");
    const dark = page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" });
    await dark.focus();
    await page.keyboard.press("Space");
    await expect(dark).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Enter");
    await expect(dark).toHaveAttribute("aria-checked", "false");
    for (const width of [320, 360, 375, 1440]) {
      await page.setViewportSize({ width, height: 700 });
      const box = (await dark.boundingBox())!;
      expect(box.width, `${width}px`).toBeGreaterThanOrEqual(24);
      expect(box.height, `${width}px`).toBeGreaterThanOrEqual(24);
      expect(box.x + box.width, `${width}px`).toBeLessThanOrEqual(width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${width}px`).toBeLessThanOrEqual(0);
    }
  });
});

// Ship Studio's preview adds scripts of its own to every page: a style and two scripts, with line breaks, at the top of
// the head, and three more at its end. React, which matches the elements it expects in the head in order, met those
// line breaks where it expected the site's first script, gave up on the server's page and built it again (in
// development, the preview's "2 Issues"): every script of the site ended up on the page twice.
test("a tool's own scripts in the head leave the page as the server sent it: React builds nothing twice", async ({ page }) => {
  const top =
    '<style id="ss-hide-scrollbars">::-webkit-scrollbar{width:0}</style><script id="ss-reload-suppress">\n(function () {\n  window.__ssReloadSuppress = 1;\n})();\n</script>\n' +
    '<script id="ss-scroll-restore">\n(function () {\n  window.__ssScroll = 1;\n})();\n</script>\n';
  const end = "<script>window.__ssAlive=1</script>\n<script>window.__ssSelectInit=true</script>\n<script>window.__ssCommentsInit=true</script>\n";
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() !== "document") return route.continue();
    const res = await route.fetch();
    const html = (await res.text()).replace("<head>", `<head>${top}`).replace("</head>", `${end}</head>`);
    await route.fulfill({ response: res, body: html });
  });
  for (const path of ["/", "/cv/", "/work/voy/"]) {
    await page.goto(path);
    await page.waitForFunction(() => Object.keys(document.querySelector("[data-window]")!).some((k) => k.startsWith("__reactFiber")));
    const scripts = await page.evaluate((own) => {
      const react = (el: Element) => Object.keys(el).some((k) => k.startsWith("__reactFiber"));
      const inline = [...document.querySelectorAll("script:not([src])")];
      return {
        twice: inline.map((el) => el.textContent).filter((text, i, all) => all.indexOf(text) !== i).map((text) => text!.slice(0, 40)),
        site: own.map((text) => inline.filter((el) => el.textContent === text).map(react)),
        tool: ["ss-reload-suppress", "ss-scroll-restore"].map((id) => [...document.querySelectorAll(`#${id}`)].map(react)),
      };
    }, [THEME_SCRIPT, MATCH_SCRIPT, VIEW_SCRIPT, GREETING_SCRIPT]);
    expect(scripts.twice, path).toEqual([]);
    expect(scripts.site, path).toEqual([[true], [true], [true], [true]]);
    expect(scripts.tool, path).toEqual([[false], [false]]);
  }
});

test("a visitor's choices hold from the first paint: dark mode, the terminal's circle and the work's view are set before anything is drawn", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    localStorage.setItem("terminal", "matches");
    sessionStorage.setItem("work-view-choice", "list");
    const seen: string[] = [];
    Object.assign(window, { seen });
    // What the page says of each choice as each element it draws comes in, before the browser can draw it.
    new MutationObserver((records) => {
      for (const r of records)
        for (const n of r.addedNodes)
          if (n instanceof HTMLElement && document.body && n.parentElement === document.body && !n.hidden && !(n instanceof HTMLScriptElement)) {
            const d = document.documentElement.dataset;
            seen.push(`${n.tagName}: ${d.theme} ${d.terminal} ${d.workView}`);
          }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("/");
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen.length).toBeGreaterThan(2);
  for (const s of seen) expect(s.split(": ")[1], s).toBe("dark matches list");
});

// The owner: the title bar's lights do nothing, so they're outlines in the menu's grey, as its moon is, and only the
// Terminal's, which close, minimise and go full screen, are filled in their colours.
test.describe("the title bar's lights", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`are outlines in the menu's grey, not filled like the Terminal's working lights (${theme})`, async ({ page }) => {
      await page.goto("/");
      const bar = page.locator("[data-navbar]");
      if (theme === "dark") {
        await bar.getByRole("switch", { name: "Dark mode" }).click();
        await expect(bar.getByRole("switch", { name: "Dark mode" })).toHaveAttribute("aria-checked", "true");
      }
      const look = await bar.evaluate((b) => ({
        menu: getComputedStyle(b.querySelector("nav a:not([aria-current])")!).color,
        lights: [...b.querySelectorAll(":scope > span[aria-hidden='true'] > i")].map((i) => {
          const c = getComputedStyle(i);
          return { fill: c.backgroundColor, line: c.borderTopStyle, width: parseFloat(c.borderTopWidth), colour: c.borderTopColor, size: i.getBoundingClientRect().width };
        }),
      }));
      expect(look.lights).toHaveLength(3);
      for (const light of look.lights) {
        expect(light.fill).toBe("rgba(0, 0, 0, 0)");
        expect(light.line).toBe("solid");
        expect(light.width).toBeGreaterThanOrEqual(1);
        expect(light.colour).toBe(look.menu);
        expect(light.size).toBe(12);
      }
      const working = await page
        .locator("[data-window] [data-light]")
        .evaluateAll((ls) => ls.map((l) => getComputedStyle(l, "::before").backgroundColor));
      expect(working).toEqual(["rgb(255, 95, 87)", "rgb(254, 188, 46)", "rgb(40, 200, 64)"]);
    });
  }

  test("the style guide draws the bar as it is: its lights are outlines too", async ({ page }) => {
    await page.goto("/design-system/");
    const fills = await page
      .locator("section[aria-labelledby='window'] [aria-hidden='true'] span > i")
      .evaluateAll((is) => is.map((i) => [getComputedStyle(i).backgroundColor, getComputedStyle(i).borderTopStyle]));
    expect(fills).toEqual(Array(3).fill(["rgba(0, 0, 0, 0)", "solid"]));
  });
});

test.describe("hero window", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const W = "[data-window]";

  test("holds the headline as a Claude Code message, in Terminal's type, titled with the name, the page and London's time", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-17T16:48:00Z"));
    await page.goto("/");
    const win = page.locator(W);
    await expect(win.locator("h1")).toContainText("AI-first Design Engineer");
    await expect(win.locator("[data-title]")).toHaveText(new RegExp(`^Tasos — ${welcomes} — London 16:48$`));
    const [size, line, family, dot] = await win
      .locator("h1")
      .evaluate((h) => [getComputedStyle(h).fontSize, getComputedStyle(h).lineHeight, getComputedStyle(h).fontFamily, getComputedStyle(h, "::before").content]);
    expect([size, line]).toEqual(["12px", "18px"]);
    expect(family).toMatch(/^ui-monospace/);
    expect(dot).toContain("●");
    await expect(win.getByText("Ask me anything about my work")).toBeVisible();
    // Fixed to the screen at the hero's bottom left, beside the portrait: the page's frame (16px) plus the window's
    // inset (48px).
    const box = (await win.boundingBox())!;
    expect(Math.round(box.x)).toBe(64);
    expect(Math.round(900 - (box.y + box.height))).toBe(64);
  });

  test("drags anywhere on the screen, down off the hero, and stays there over the list as the page scrolls", async ({ page }) => {
    await page.goto("/");
    const win = page.locator(W);
    const bar = (await win.locator("[data-bar]").boundingBox())!;
    const before = (await win.boundingBox())!;
    await page.mouse.move(bar.x + 120, bar.y + 10);
    await page.mouse.down();
    await page.mouse.move(bar.x + 620, bar.y + 70, { steps: 6 });
    await page.mouse.up();
    const moved = (await win.boundingBox())!;
    // 60px down is below the hero's edge, where the window used to stop.
    expect(Math.round(moved.x - before.x)).toBe(500);
    expect(Math.round(moved.y - before.y)).toBe(60);
    await page.mouse.wheel(0, 1200);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(900);
    const after = (await win.boundingBox())!;
    expect([Math.round(after.x), Math.round(after.y)]).toEqual([Math.round(moved.x), Math.round(moved.y)]);
    const list = (await page.locator("#work").boundingBox())!;
    expect(list.y).toBeLessThan(after.y);
    // It never goes under the title bar at the top.
    const bar2 = (await win.locator("[data-bar]").boundingBox())!;
    await page.mouse.move(bar2.x + 120, bar2.y + 10);
    await page.mouse.down();
    await page.mouse.move(bar2.x + 120, -200, { steps: 6 });
    await page.mouse.up();
    const nav = (await page.locator("header[data-navbar]").boundingBox())!;
    expect((await win.boundingBox())!.y).toBeGreaterThanOrEqual(nav.y + nav.height - 0.5);
  });

  test("sits above everything, and on a short screen shrinks to stay under the site's title bar", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 360 });
    await page.goto("/");
    const win = page.locator(W);
    const nav = (await page.locator("header[data-navbar]").boundingBox())!;
    const box = (await win.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(nav.y + nav.height);
    const [w, n, frame] = await page.evaluate(() =>
      [
        getComputedStyle(document.querySelector("[data-window]")!).zIndex,
        getComputedStyle(document.querySelector("[data-navbar]")!).zIndex,
        getComputedStyle(document.body, "::after").zIndex,
      ].map(Number),
    );
    expect(w).toBeGreaterThan(n);
    expect(w).toBeGreaterThan(frame);
    // Its title bar is its own to grab: nothing lies over it.
    const bar = (await win.locator("[data-bar]").boundingBox())!;
    const point = [bar.x + bar.width / 2, bar.y + bar.height / 2];
    expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest("[data-window]"), point)).toBe(true);
  });

  test("follows you to other pages, where it keeps its place and its conversation, through a reload too", async ({ page }) => {
    await page.goto("/");
    const win = page.locator(W);
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("what is your process?");
    await field.press("Enter");
    await expect(win.getByRole("log")).toContainText("Systematically.");
    const bar = (await win.locator("[data-bar]").boundingBox())!;
    await page.mouse.move(bar.x + 120, bar.y + 10);
    await page.mouse.down();
    await page.mouse.move(bar.x + 420, bar.y - 140, { steps: 6 });
    await page.mouse.up();
    const placed = (await win.boundingBox())!;
    const at = (b: { x: number; y: number }) => [Math.round(b.x), Math.round(b.y)];
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "CV" }).click();
    await expect(page).toHaveURL(/\/cv\/$/);
    await expect(win.getByRole("log")).toContainText("Systematically.");
    expect(at((await win.boundingBox())!)).toEqual(at(placed));
    // The page's own heading is its only h1: here the window's greeting is a message.
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(win.locator("h1")).toHaveCount(0);
    await page.reload();
    await expect(win.getByRole("log")).toContainText("Systematically.");
    await expect.poll(async () => at((await win.boundingBox())!)).toEqual(at(placed));
  });

  for (const path of ["/work/voy/", "/cv/", "/design-system/"]) {
    test(`on ${path}, opened first, it waits at the bottom right, clear of the page's heading`, async ({ page }) => {
      await page.goto(path);
      const win = page.locator(W);
      await expect(win).toBeVisible();
      await expect(win.getByRole("textbox", { name: /Ask a question/ })).toBeVisible();
      const box = (await win.boundingBox())!;
      expect(Math.round(1440 - (box.x + box.width))).toBe(64);
      expect(Math.round(900 - (box.y + box.height))).toBe(64);
      const h1 = (await page.locator("main h1").boundingBox())!;
      const overlaps = h1.x < box.x + box.width && box.x < h1.x + h1.width && h1.y < box.y + box.height && box.y < h1.y + h1.height;
      expect(overlaps).toBe(false);
    });
  }

  test("on a phone, inner pages start with the window in its tab, one tap from open", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/work/voy/");
    await expect(page.locator(W)).toBeHidden();
    const tab = page.getByRole("button", { name: /^Open the terminal/ });
    await expect(tab).toBeVisible();
    await tab.click();
    await expect(page.locator(W)).toBeVisible();
    await expect(page.locator(W).getByRole("textbox", { name: /Ask a question/ })).toBeFocused();
  });

  // The owner found the nav's Work unresponsive at times. Dragged up against the site's title bar, the window's top
  // resize edge, which reaches 4px past the window, lay over the foot of the links, and a click there resized it.
  test("dragged up as far as it goes, it leaves every link in the site's title bar whole to click", async ({ page }) => {
    await page.goto("/");
    const win = page.locator(W);
    const bar = (await win.locator("[data-bar]").boundingBox())!;
    const work = page.locator("[data-navbar]").getByRole("link", { name: "Work" });
    const link = (await work.boundingBox())!;
    await page.mouse.move(bar.x + 120, bar.y + 10);
    await page.mouse.down();
    await page.mouse.move(link.x + link.width / 2, 0, { steps: 8 });
    await page.mouse.up();
    const nav = (await page.locator("header[data-navbar]").boundingBox())!;
    const top = (await win.boundingBox())!.y;
    expect(top).toBeGreaterThan(nav.y + nav.height);
    expect(top).toBeLessThanOrEqual(nav.y + nav.height + 4);
    const missed = await page.evaluate(() =>
      [...document.querySelectorAll("[data-navbar] a")].flatMap((a) => {
        const b = a.getBoundingClientRect();
        const off: string[] = [];
        for (let y = Math.ceil(b.top); y < b.bottom; y++)
          for (let x = Math.ceil(b.left); x < b.right; x += 2) if (!a.contains(document.elementFromPoint(x, y))) off.push(`${a.textContent} at ${x},${y}`);
        return off;
      }),
    );
    expect(missed).toEqual([]);
    // A click at the foot of Work takes you to the work page.
    await page.mouse.click(link.x + link.width / 2, link.y + link.height - 1);
    await expect(page).toHaveURL(/\/work\/$/);
  });

  test("drags by its title bar, and resizes from a corner to whole cells", async ({ page }) => {
    await page.goto("/");
    const win = page.locator(W);
    const bar = (await win.locator("[data-bar]").boundingBox())!;
    const before = (await win.boundingBox())!;
    await page.mouse.move(bar.x + 120, bar.y + 10);
    await page.mouse.down();
    await page.mouse.move(bar.x + 320, bar.y - 90, { steps: 5 });
    await page.mouse.up();
    const moved = (await win.boundingBox())!;
    expect(Math.round(moved.x - before.x)).toBe(200);
    expect(Math.round(moved.y - before.y)).toBe(-100);
    const grip = (await win.locator("[data-grip='se']").boundingBox())!;
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(grip.x - 200, grip.y - 90, { steps: 5 });
    await page.mouse.up();
    // Cells of Terminal's 12px type: 7.2px wide in JetBrains Mono, 18px lines, inside 14px and 10px of padding.
    const [width, body] = await win.locator("[data-body]").evaluate((b) => [b.clientWidth, b.clientHeight]);
    expect(Math.round((width - 28) / 7.2)).toBeLessThan(64);
    expect((body - 20) / 18).toBeLessThan(12);
    expect((body - 20) / 18).toBeGreaterThanOrEqual(8);
    expect((body - 20) % 18).toBe(0);
  });

  test("its title shows whole on the home page with every welcome, London's time and sky included", async ({ page }) => {
    // It was cut by 12px ("London 2…"); the owner chose to narrow the gaps either side of it by 8px. The welcomes are
    // as short as that room allows with the widest temperature after them.
    // Two page loads for every welcome: under the whole suite's load this ran 20 to 28 seconds and once passed the 30.
    test.slow();
    await page.clock.setFixedTime(new Date("2026-07-01T15:05:00Z"));
    await page.route("**/api/weather.php", (r) => r.fulfill({ json: { t: -12, code: 73, day: true } }));
    const title = page.locator(W).locator("[data-title]");
    for (const [i, words] of WELCOME.entries()) {
      // The visit said the one before it last, so this load says this one.
      await page.goto("/word-ascii/");
      await page.evaluate((last) => sessionStorage.setItem("terminal:welcome", String(last)), (i + WELCOME.length - 1) % WELCOME.length);
      await page.goto("/");
      await expect(title).toHaveText(`Tasos — ${words} — London 16:05 −12°C`);
      for (const part of ["[data-title]", "[data-title] > span"])
        for (const overflow of await page.locator(W).locator(part).evaluateAll((els) => els.map((el) => el.scrollWidth - el.clientWidth)))
          expect(overflow, `${words}: ${part}`).toBeLessThanOrEqual(0);
    }
  });

  test("its title welcomes each reload of the home page with the next line, in turn", async ({ page }) => {
    await page.goto("/");
    const title = page.locator(W).locator("[data-title]");
    await expect(title).toHaveText(new RegExp(`^Tasos — ${welcomes} — London`));
    const said = async () => WELCOME.indexOf(/^Tasos — (.+?) — London/.exec((await title.textContent()) ?? "")?.[1] ?? "");
    // The page arrives with the first welcome as a hidden placeholder and shows the visit's own once its script has
    // picked it and kept its turn. On a slow machine the placeholder is still there after the load, so the title is
    // read only once it shows the turn the visit keeps.
    const turn = () => page.evaluate(() => Number(sessionStorage.getItem("terminal:welcome") ?? -1));
    await expect.poll(async () => (await turn()) >= 0 && (await said()) === (await turn())).toBe(true);
    const first = await turn();
    for (let n = 1; n <= 3; n++) {
      await page.reload();
      const next = (first + n) % WELCOME.length;
      await expect.poll(async () => [await turn(), await said()]).toEqual([next, next]);
    }
    // Moving from page to page within the visit keeps the welcome it had: the next comes with the next load.
    await page.locator("[data-navbar]").getByRole("link", { name: "CV" }).click();
    await expect(title).toContainText("Tasos — CV — London");
    await page.locator("[data-navbar]").getByRole("link", { name: /^Tasos/ }).click();
    await expect.poll(said).toBe((first + 3) % WELCOME.length);
  });

  test("only the home page takes a welcome's turn: a load of any other page leaves it where it was", async ({ page }) => {
    await page.addInitScript(() => sessionStorage.getItem("terminal:welcome") ?? sessionStorage.setItem("terminal:welcome", "2"));
    await page.clock.setFixedTime(new Date("2026-12-17T16:48:00Z"));
    for (const path of ["/cv/", "/work/voy/", "/design-system/"]) {
      await page.goto(path);
      await expect(page.locator(W).locator("[data-title]")).toContainText("London 16:48");
      expect(await page.evaluate(() => sessionStorage.getItem("terminal:welcome")), path).toBe("2");
    }
    await page.goto("/");
    await expect(page.locator(W).locator("[data-title]")).toHaveText(`Tasos — ${WELCOME[3]} — London 16:48`);
  });

  test("its title shows London's sky after the time: an icon in the title's colour, and the temperature", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-17T16:48:00Z"));
    await page.route("**/api/weather.php", (r) => r.fulfill({ json: { t: 8, code: 61, day: true } }));
    await page.goto("/cv/");
    const title = page.locator(W).locator("[data-title]");
    await expect(title).toHaveText("Tasos — CV — London 16:48 8°C");
    const icon = title.locator("[data-sky] svg");
    await expect(icon).toHaveAttribute("data-icon", "rain");
    const [stroke, colour, height] = await icon.evaluate((svg) => [
      getComputedStyle(svg).stroke,
      getComputedStyle(svg.closest("[data-title]")!).color,
      svg.getBoundingClientRect().height,
    ]);
    expect(stroke).toBe(colour);
    expect(height).toBe(14);
  });

  test("its title keeps the temperature on the line of every other word, the sky icon centred on its digits", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-17T16:48:00Z"));
    await page.route("**/api/weather.php", (r) => r.fulfill({ json: { t: 10, code: 3, day: true } }));
    await page.goto("/cv/");
    const title = page.locator(W).locator("[data-title]");
    await expect(title).toHaveText("Tasos — CV — London 16:48 10°C");
    // Each run of words by its own box: words in one font on one line share their top and bottom.
    const m = await title.evaluate((t) => {
      const words = (node: Node) => {
        const r = document.createRange();
        r.selectNodeContents(node);
        const { top, bottom } = r.getBoundingClientRect();
        return { top, bottom, middle: (top + bottom) / 2 };
      };
      const spans = [...t.querySelectorAll("span")];
      const sky = t.querySelector("[data-sky]")!;
      const icon = sky.querySelector("svg")!.getBoundingClientRect();
      return {
        place: words(spans.find((s) => s.textContent?.startsWith("Tasos"))!),
        time: words(spans.find((s) => s.textContent === "16:48")!),
        degrees: words([...sky.childNodes].find((n) => n.nodeType === Node.TEXT_NODE)!),
        icon: (icon.top + icon.bottom) / 2,
      };
    });
    const said = JSON.stringify(m);
    expect(Math.abs(m.degrees.bottom - m.time.bottom), said).toBeLessThanOrEqual(0.5);
    expect(Math.abs(m.degrees.top - m.time.top), said).toBeLessThanOrEqual(0.5);
    expect(Math.abs(m.time.bottom - m.place.bottom), said).toBeLessThanOrEqual(0.5);
    expect(Math.abs(m.icon - m.degrees.middle), said).toBeLessThanOrEqual(1);
  });

  test("its title shows no weather where there is none to read, as off the live site", async ({ page }) => {
    await page.route("**/api/weather.php", (r) => r.fulfill({ status: 503, body: "" }));
    await page.clock.setFixedTime(new Date("2026-12-17T16:48:00Z"));
    await page.goto("/cv/");
    await expect(page.locator(W).locator("[data-title]")).toHaveText("Tasos — CV — London 16:48");
    await expect(page.locator(W).locator("[data-sky]")).toHaveCount(0);
  });

  test("a long breadcrumb gives way in the title: the time and the sky stay whole", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-17T16:48:00Z"));
    await page.route("**/api/weather.php", (r) => r.fulfill({ json: { t: 8, code: 3, day: true } }));
    await page.goto("/work/eucalyptus/");
    const title = page.locator(W).locator("[data-title]");
    await expect(title).toHaveText("Tasos — Work — Eucalyptus Design System — London 16:48 8°C");
    // The title's parts: the folder, the breadcrumb, then the clock with the sky.
    const [crumbs, clock] = [title.locator(":scope > span").nth(1), title.locator(":scope > span").nth(2)];
    // The breadcrumb is cut with an ellipsis; the clock and the sky show in full, inside the title.
    expect(await crumbs.evaluate((el) => [getComputedStyle(el).textOverflow, el.scrollWidth > el.clientWidth])).toEqual(["ellipsis", true]);
    expect(await clock.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    const [t, c] = [(await title.boundingBox())!, (await clock.boundingBox())!];
    expect(c.x + c.width).toBeLessThanOrEqual(t.x + t.width + 0.5);
  });

  test("its title is a breadcrumb: the page or the project you are on, as you move from page to page", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date("2026-07-01T15:05:00Z"));
    await page.goto("/");
    const title = page.locator(W).locator("[data-title]");
    await expect(title).toHaveText(new RegExp(`^Tasos — ${welcomes} — London 16:05$`));
    await page.locator("[data-navbar]").getByRole("link", { name: "System" }).click();
    await expect(page).toHaveURL(/\/design-system\/$/);
    await expect(title).toHaveText("Tasos — Design system — London 16:05");
    await page.locator("[data-navbar]").getByRole("link", { name: "Work" }).click();
    await expect(page).toHaveURL(/\/work\/$/);
    await expect(title).toHaveText("Tasos — Work — London 16:05");
    await page.goto("/work/eucalyptus/");
    await expect(title).toHaveText("Tasos — Work — Eucalyptus Design System — London 16:05");
    await page.goto("/nope/");
    await expect(page.locator("main h1")).toHaveText("This page isn’t here.");
    await expect(title).toHaveText("Tasos — Not found — London 16:05");
    // The 404 page's own status is the one expected message; anything else, such as a hydration mismatch, fails.
    expect(errors.filter((e) => !/status of 404/.test(e)), "no hydration mismatch on any page").toEqual([]);
  });

  test("its clock keeps London's time, turning over with the minute", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-17T16:48:30Z") });
    await page.goto("/");
    const title = page.locator(W).locator("[data-title]");
    await expect(title).toHaveText(new RegExp(`^Tasos — ${welcomes} — London 16:48$`));
    await page.clock.fastForward("00:45");
    await expect(title).toHaveText(new RegExp(`^Tasos — ${welcomes} — London 16:49$`));
  });

  test("on a phone its title keeps to the name and the page: the clock needs a wider bar", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await expect(page.locator(W).locator("[data-title]")).toHaveText(new RegExp(`^Tasos — ${welcomes}$`), { useInnerText: true });
  });

  test("answers a typed question in writing, says what it can answer, and runs a command", async ({ page }) => {
    await page.goto("/");
    const win = page.locator(W);
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("did you work at Trainline?");
    await field.press("Enter");
    const log = win.getByRole("log");
    await expect(log).toContainText("did you work at Trainline?");
    await expect(log).toContainText("Trainline, Mar 2022");
    await expect(log.getByRole("link", { name: /Trainline/ })).toHaveAttribute("href", "/work/trainline/");
    // A question off the subject is told so; one with no written answer says what it can answer.
    await field.fill("what is the capital of peru?");
    await field.press("Enter");
    await expect(log).toContainText("this terminal only knows my work");
    await field.fill("can you juggle?");
    await field.press("Enter");
    await expect(log).toContainText("roles, skills, work, process, availability or this site");
    await field.fill("open the cv");
    await field.press("Enter");
    await expect(page).toHaveURL(/\/cv\/$/);
  });

  test("thinks before it answers, as Claude Code does: a spinning star and a random Greek-rooted word", async ({ page }) => {
    await page.goto("/");
    const win = page.locator(W);
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("what is your process?");
    const asked = Date.now();
    await field.press("Enter");
    const thinking = win.locator("[data-part='thinking']");
    await expect(thinking).toBeVisible();
    await expect(thinking).toHaveText(/^\S\s*[A-Z][a-z]+ing…$/);
    const glyph = () => thinking.locator("[data-glyph]").innerText();
    const first = await glyph();
    await expect.poll(glyph).not.toBe(first);
    await expect(win.getByRole("log")).toContainText("Systematically.");
    await expect(thinking).toHaveCount(0);
    // The owner: long enough to read the word, two seconds at least.
    expect(Date.now() - asked).toBeGreaterThanOrEqual(2000);
  });

  test("never thinks the same word twice in a visit, from page to page and through a reload", async ({ page }) => {
    await page.goto("/");
    const win = page.locator(W);
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    const thinking = win.locator("[data-part='thinking']");
    const words: string[] = [];
    for (const question of ["what is your process?", "what tools do you use?", "what is your process?"]) {
      await field.fill(question);
      await field.press("Enter");
      words.push((await thinking.innerText()).replace(/^\S\s*|…$/g, ""));
      await expect(thinking).toHaveCount(0);
      if (words.length === 2) await page.reload();
    }
    expect(new Set(words).size, words.join(", ")).toBe(3);
    const kept = await page.evaluate(() => JSON.parse(sessionStorage.getItem("terminal:thinking") ?? "[]"));
    expect(kept).toEqual(words);
  });

  test("gives the field room to write: two lines to start, growing with the text, Shift+Enter for a new line", async ({ page }) => {
    await page.goto("/");
    const field = page.locator(W).getByRole("textbox", { name: /Ask a question/ });
    const start = (await field.boundingBox())!.height;
    expect(start).toBeGreaterThanOrEqual(36);
    await field.fill("design ".repeat(60));
    const grown = (await field.boundingBox())!.height;
    expect(grown).toBeGreaterThan(start);
    expect(grown).toBeLessThanOrEqual(4 * 18 + 1);
    await field.fill("one");
    await field.press("Shift+Enter");
    await field.type("two");
    await expect(field).toHaveValue("one\ntwo");
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`is the page's opposite in ${scheme} mode, and everything in it passes`, async ({ page }) => {
      await page.addInitScript((theme) => localStorage.setItem("theme", theme), scheme);
      await page.goto("/");
      const win = page.locator(W);
      expect(await win.evaluate((w) => getComputedStyle(w).backgroundColor)).toBe(scheme === "light" ? "rgb(30, 30, 30)" : "rgb(255, 255, 255)");
      const field = win.getByRole("textbox", { name: /Ask a question/ });
      await field.fill("tell me about the booking engine");
      await field.press("Enter");
      await expect(win.getByRole("log")).toContainText("booking engine");
      const results = await new AxeBuilder({ page }).include(W).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(results.violations.map((v) => v.id)).toEqual([]);
    });
  }

  test("its field shows the focus ring when reached by keyboard, not when clicked with the mouse", async ({ page }) => {
    await page.goto("/");
    const field = page.locator(W).getByRole("textbox", { name: /Ask a question/ });
    const ring = () => field.evaluate((f) => getComputedStyle(f).outlineStyle);
    await field.click();
    await expect(field).toBeFocused();
    expect(await ring()).toBe("none");
    // Opening full screen with the mouse puts the cursor in the field, without a ring.
    await page.locator(W).getByRole("button", { name: "Full screen", exact: true }).click();
    await expect(field).toBeFocused();
    expect(await ring()).toBe("none");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(field).toBeFocused();
    expect(await ring()).not.toBe("none");
  });

  test("its three lights are buttons, each at least 24px to hit, labelled close, minimise and full screen", async ({ page }) => {
    await page.goto("/");
    const bar = page.locator(W).locator("[data-bar]");
    for (const name of ["Close", "Minimise", "Full screen"]) {
      const b = bar.getByRole("button", { name, exact: true });
      await expect(b).toBeVisible();
      const box = (await b.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(24);
      expect(box.height).toBeGreaterThanOrEqual(24);
    }
  });

  test("green fills the screen as a full terminal, the page still behind it; green again or Esc puts it back", async ({ page }) => {
    await page.goto("/");
    const win = page.locator(W);
    const before = (await win.boundingBox())!;
    await win.getByRole("button", { name: "Full screen", exact: true }).click();
    const full = (await win.boundingBox())!;
    expect(full.width).toBeGreaterThan(1440 - 2 * 24);
    expect(full.height).toBeGreaterThan(900 - 2 * 24);
    await expect(win.getByRole("textbox", { name: /Ask a question/ })).toBeFocused();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");
    await page.keyboard.press("Escape");
    expect(await win.boundingBox()).toEqual(before);
    await win.getByRole("button", { name: "Full screen", exact: true }).click();
    await win.getByRole("button", { name: "Exit full screen", exact: true }).click();
    expect(await win.boundingBox()).toEqual(before);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe("hidden");
  });

  test("every state it is in carries from page to page and through a reload: full screen, folded and closed", async ({ page }) => {
    // The owner: "the mode of the terminal should be persistent when navigating from page to page. Also all modes
    // should be persistent." Full screen used to give way to the next page and to a reload.
    await page.goto("/");
    const win = page.locator(W);
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await win.getByRole("button", { name: "Full screen", exact: true }).click();
    await field.fill("open the cv");
    await field.press("Enter");
    await expect(page).toHaveURL(/\/cv\/$/);
    await expect(win).toHaveAttribute("data-mode", "zoomed");
    await expect(win.locator("[data-title]")).toContainText("CV");
    // Full screen hides the page it opened, so the terminal says where it is.
    await expect(win.getByRole("log")).toContainText("Opened the CV behind this window: Esc or the green light shows it.");
    await page.reload();
    await expect(win).toHaveAttribute("data-mode", "zoomed");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");
    await win.getByRole("button", { name: "Exit full screen", exact: true }).click();
    await win.getByRole("button", { name: "Minimise", exact: true }).click();
    await expect(win).toHaveAttribute("data-mode", "folded");
    await page.locator("[data-navbar]").getByRole("link", { name: "System" }).click();
    await expect(page).toHaveURL(/\/design-system\/$/);
    await expect(win).toHaveAttribute("data-mode", "folded");
    await page.reload();
    await expect(win).toHaveAttribute("data-mode", "folded");
    await win.getByRole("button", { name: "Close", exact: true }).click();
    await page.locator("[data-navbar]").getByRole("link", { name: "CV" }).click();
    await expect(page).toHaveURL(/\/cv\/$/);
    await expect(win).toBeHidden();
    await expect(page.getByRole("button", { name: /^Open the terminal/ })).toBeVisible();
    await page.reload();
    await expect(win).toBeHidden();
  });

  test("a browser that keeps nothing for the site still gets the whole terminal, and nothing breaks", async ({ page }) => {
    // A visitor can block every site's data (Safari, Firefox and Chrome all let them), and then the browser's storage
    // throws as soon as it is touched. The window, its conversation and the choices still work, page by page.
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      for (const name of ["sessionStorage", "localStorage"])
        Object.defineProperty(window, name, {
          configurable: true,
          get() {
            throw new DOMException("The operation is insecure.", "SecurityError");
          },
        });
    });
    await page.goto("/");
    const win = page.locator(W);
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("voy");
    await field.press("Enter");
    await expect(win.locator("[data-printout='/work/voy/']")).toBeVisible();
    await win.getByRole("button", { name: "Minimise", exact: true }).click();
    await expect(win).toHaveAttribute("data-mode", "folded");
    await page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.locator("[data-navbar]").getByRole("link", { name: "CV" }).click();
    await expect(page).toHaveURL(/\/cv\/$/);
    await expect(win).toHaveAttribute("data-mode", "folded");
    expect(errors).toEqual([]);
  });

  test("a kept window it can't read, damaged or from another version of the site, opens as on a fresh visit, and nothing breaks", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    // Its state without its size.
    await page.addInitScript(() => sessionStorage.setItem("terminal:window", JSON.stringify({ mode: "zoomed", box: null })));
    await page.goto("/");
    const win = page.locator(W);
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("voy");
    await field.press("Enter");
    await expect(win.locator("[data-printout='/work/voy/']")).toBeVisible();
    await expect(win).toHaveAttribute("data-mode", "open");
    expect(errors).toEqual([]);
  });

  test("a kept conversation it can only partly read keeps the turns it can, and nothing breaks", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() =>
      sessionStorage.setItem(
        "terminal:turns",
        JSON.stringify([
          { id: 1, question: "kept", answer: "A turn it can read.", ready: true },
          { id: 2, question: { text: "not words" }, answer: "A turn it can’t.", ready: true },
          { id: 3, question: "links", answer: "Its links went wrong; its words didn’t.", links: "not a list", ready: true },
          null,
          7,
        ]),
      ),
    );
    await page.goto("/");
    const log = page.locator(W).getByRole("log");
    await expect(log).toContainText("A turn it can read.");
    await expect(log).toContainText("Its links went wrong; its words didn’t.");
    await expect(log).not.toContainText("A turn it can’t.");
    expect(errors).toEqual([]);
  });

  test("yellow folds the window up to its title bar, where it stands; yellow again unfolds it", async ({ page }) => {
    await page.goto("/");
    const win = page.locator(W);
    const before = (await win.boundingBox())!;
    await win.getByRole("button", { name: "Minimise", exact: true }).click();
    await expect.poll(async () => (await win.boundingBox())!.height).toBeLessThan(40);
    const folded = (await win.boundingBox())!;
    expect(Math.round(folded.y)).toBe(Math.round(before.y));
    await expect(win.getByRole("textbox", { name: /Ask a question/ })).toBeHidden();
    await win.getByRole("button", { name: "Unfold", exact: true }).click();
    await expect.poll(async () => Math.round((await win.boundingBox())!.height)).toBe(Math.round(before.height));
  });

  test("red closes the window into a tab at the bottom of the screen; the tab opens it again where it was", async ({ page }) => {
    await page.goto("/");
    const win = page.locator(W);
    const before = (await win.boundingBox())!;
    await win.getByRole("button", { name: "Close", exact: true }).click();
    await expect(win).toBeHidden();
    const tab = page.getByRole("button", { name: new RegExp(`^Open the terminal: Tasos — ${welcomes}$`) });
    await expect(tab).toBeFocused();
    const box = (await tab.boundingBox())!;
    expect(box.y + box.height).toBeGreaterThan(900 - 40);
    expect(Math.abs(box.x + box.width / 2 - 720)).toBeLessThan(2);
    // It stays at the bottom of the screen as the page scrolls.
    await page.mouse.wheel(0, 1200);
    await expect(tab).toBeInViewport();
    await tab.click();
    await expect(win).toBeVisible();
    await expect(tab).toBeHidden();
    await expect(win.getByRole("textbox", { name: /Ask a question/ })).toBeFocused();
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await win.boundingBox()).toEqual(before);
    const results = await new AxeBuilder({ page }).include(W).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });

  test("on a phone, sits docked at the bottom of the screen, as wide as it allows", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const box = (await page.locator(W).boundingBox())!;
    expect(Math.round(box.x)).toBe(12);
    expect(Math.round(box.x + box.width)).toBe(375 - 12);
    expect(Math.abs(812 - 12 - (box.y + box.height))).toBeLessThan(2);
    // The whole headline shows, from its first word, while the suggestions type.
    await page.waitForTimeout(1500);
    const body = page.locator(W).locator("[data-body]");
    expect(await body.evaluate((b) => b.scrollTop)).toBe(0);
    await expect(page.locator(W).locator("h1")).toBeInViewport({ ratio: 1 });
  });

  test("its three dots are spaced as macOS spaces them, 12px dots 8px apart, and each is still 24px to hit", async ({ page }) => {
    await page.goto("/");
    const dots = await page
      .locator(W)
      .locator("[data-light]")
      .evaluateAll((bs) =>
        bs.map((b) => {
          const r = b.getBoundingClientRect();
          const dot = getComputedStyle(b, "::before");
          const nudge = dot.translate === "none" ? 0 : parseFloat(dot.translate);
          return { centre: r.x + r.width / 2 + nudge, size: parseFloat(dot.width), hit: r.width };
        }),
      );
    expect(dots.map((d) => d.size)).toEqual([12, 12, 12]);
    expect(dots[1].centre - dots[0].centre).toBeCloseTo(20, 1);
    expect(dots[2].centre - dots[1].centre).toBeCloseTo(20, 1);
    for (const d of dots) expect(d.hit).toBeGreaterThanOrEqual(24);
  });

  test("on a phone, the title starts clear of the dots", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const zoom = (await page.locator(W).locator("[data-light='zoom']").boundingBox())!;
    const title = (await page.locator(W).locator("[data-title]").boundingBox())!;
    expect(title.x).toBeGreaterThanOrEqual(zoom.x + zoom.width + 4);
  });

  test.describe("on a touch phone", () => {
    test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

    /** A finger on the screen, through Chrome's own touch input, so the page gets real touch pointer events. */
    async function swipe(page: import("@playwright/test").Page, points: [number, number][]) {
      const cdp = await page.context().newCDPSession(page);
      const [[x, y], ...rest] = points;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (const [mx, my] of rest) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: mx, y: my }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await cdp.detach();
    }

    test("the title bar drags the window up and down, never above the nav bar", async ({ page }) => {
      await page.goto("/");
      const win = page.locator(W);
      const before = (await win.boundingBox())!;
      const x = before.x + before.width / 2;
      const y = before.y + 16;
      await swipe(page, Array.from({ length: 11 }, (_, i) => [x, y - 40 * i] as [number, number]));
      const after = (await win.boundingBox())!;
      expect(after.y).toBeLessThan(before.y - 300);
      expect(after.x).toBe(before.x);
      expect(after.width).toBe(before.width);
      // Dragged far up, it stops under the nav bar, and stays there through a reload.
      await swipe(page, [[x, after.y + 16], [x, after.y - 200], [x, 0]]);
      const nav = (await page.locator("[data-navbar]").boundingBox())!;
      const top = (await win.boundingBox())!.y;
      expect(top).toBeGreaterThanOrEqual(nav.y + nav.height - 1);
      expect(top).toBeLessThan(nav.y + nav.height + 4);
      await page.reload();
      await expect.poll(async () => Math.round((await win.boundingBox())!.y)).toBe(Math.round(top));
    });

    test("the window's log scrolls by touch", async ({ page }) => {
      const answer = "An answer long enough to wrap over several lines of the window on a phone, so the log is taller than it.";
      await page.addInitScript((a) => {
        const turns = Array.from({ length: 6 }, (_, i) => ({ id: i, question: `question ${i}`, answer: a, ready: true }));
        sessionStorage.setItem("terminal:turns", JSON.stringify(turns));
      }, answer);
      await page.goto("/");
      const body = page.locator(W).locator("[data-body]");
      await expect.poll(() => body.evaluate((b) => b.scrollHeight - b.clientHeight)).toBeGreaterThan(100);
      await body.evaluate((b) => (b.scrollTop = b.scrollHeight));
      const end = await body.evaluate((b) => b.scrollTop);
      const box = (await body.boundingBox())!;
      const x = box.x + box.width / 2;
      await swipe(page, Array.from({ length: 8 }, (_, i) => [x, box.y + 10 + 20 * i] as [number, number]));
      await expect.poll(() => body.evaluate((b) => b.scrollTop)).toBeLessThan(end - 50);
    });
  });
});

test.describe("the greeting", () => {
  test.use({ timezoneId: "Europe/London" });
  const greeting = (page: import("@playwright/test").Page) => page.locator("[data-greeting]");

  for (const [hour, words] of [
    [9, "Good morning!"],
    [15, "Good afternoon!"],
    [20, "Good evening!"],
    [2, "Hello!"],
  ] as const)
    test(`greets by the visitor's own time of day: ${words} at ${hour}:00`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(Date.UTC(2027, 0, 15, hour)));
      await page.goto("/");
      await expect(greeting(page)).toHaveText(new RegExp(`^${words} I’m an AI-first Design Engineer`));
    });

  test("is right from the first paint: the script beside it greets before the page's code has loaded", async ({ page }) => {
    await page.route("**/_next/static/chunks/**", (route) => route.abort());
    await page.clock.setFixedTime(new Date(Date.UTC(2027, 0, 15, 20)));
    await page.goto("/");
    await expect(greeting(page)).toHaveText(/^Good evening! I’m an AI-first Design Engineer/);
  });

  test("keeps to the time of day when you come back to the home page from another", async ({ page }) => {
    await page.clock.setFixedTime(new Date(Date.UTC(2027, 0, 15, 20)));
    await page.goto("/cv/");
    await expect(greeting(page)).toHaveText(/^Good evening! I’m an AI-first Design Engineer/);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Tasos:" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("h1[data-greeting]")).toHaveText(/^Good evening! I’m an AI-first Design Engineer/);
  });

  for (const width of [1440, 375])
    test(`its longest words take no more room than hello at ${width}px: the window fits as it did`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      // The greeting's lines, and how far the window's inside scrolls (a phone's does: its window is smaller than its
      // words). Inside the window, that is: its frame's resize grips reach a few pixels past its edge by design.
      const fit = () =>
        page.locator("[data-window] textarea").evaluate((el) => {
          let b: Element | null = el;
          while (b && !b.hasAttribute("data-window") && b.scrollHeight <= b.clientHeight + 1) b = b.parentElement;
          const words = document.querySelector("[data-greeting]")!;
          return {
            lines: Math.round(words.getBoundingClientRect().height / parseFloat(getComputedStyle(words).lineHeight)),
            over: !b || b.hasAttribute("data-window") ? 0 : b.scrollHeight - b.clientHeight,
          };
        });
      await page.clock.setFixedTime(new Date(Date.UTC(2027, 0, 15, 2)));
      await page.goto("/");
      await expect(greeting(page)).toHaveText(/^Hello!/);
      const hello = await fit();
      await page.clock.setFixedTime(new Date(Date.UTC(2027, 0, 15, 15)));
      await page.reload();
      await expect(greeting(page)).toHaveText(/^Good afternoon!/);
      expect(await fit()).toEqual(hello);
      if (width >= 1024) expect(hello.over).toBe(0);
    });

  test("says hello without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    await expect(greeting(page)).toHaveText(/^Hello! I’m an AI-first Design Engineer/);
    await context.close();
  });
});

test.describe("the nudge", () => {
  const NUDGE = "Still there? This cursor has blinked about forty times waiting for you. How’s your day going?";
  // The terminal is running before the clock jumps: once its prompt types a suggestion, the page has taken over and
  // the quiet stretch has begun. (A jump before then is lost on a busy machine: the stretch would start after it.)
  const running = (p: import("@playwright/test").Page) =>
    expect(p.locator('[data-window] form [aria-hidden="true"]').first()).toHaveText(/\S/);

  test("after a quiet stretch it asks how the visitor's day is going, with three answers, once a visit, and never takes the focus", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await running(page);
    const win = page.locator("[data-window]");
    // Found by its role attribute: an empty log is hidden until it holds something.
    const log = win.locator('[role="log"]');
    await page.clock.fastForward(30_000);
    await expect(log).not.toContainText("Still there?");
    await page.clock.fastForward(20_000);
    await expect(log).toContainText(NUDGE);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    for (const answer of ["Good", "Busy", "Just looking"]) await expect(win.getByRole("button", { name: answer, exact: true })).toBeVisible();
    await win.getByRole("button", { name: "Busy", exact: true }).click();
    await page.clock.fastForward(3_000);
    await expect(log).toContainText("Then I’ll keep it short");
    // Once a visit: a reload keeps the one it said, and says no other.
    await page.reload();
    await running(page);
    await page.clock.fastForward(60_000);
    await expect(log.getByText(NUDGE)).toHaveCount(1);
  });

  test("an answer picked by keyboard leaves the focus at the prompt; a finger's leaves the phone's keyboard shut", async ({ page, browser }) => {
    await page.clock.install();
    await page.goto("/");
    await running(page);
    const win = page.locator("[data-window]");
    await page.clock.fastForward(50_000);
    await win.getByRole("button", { name: "Good", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(win.getByRole("textbox", { name: /Ask a question/ })).toBeFocused();

    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const tap = await phone.newPage();
    await tap.clock.install();
    await tap.goto("/");
    await running(tap);
    const win2 = tap.locator("[data-window]");
    await tap.clock.fastForward(50_000);
    await win2.getByRole("button", { name: "Busy", exact: true }).tap();
    await tap.clock.fastForward(3_000);
    await expect(win2.locator('[role="log"]')).toContainText("Then I’ll keep it short");
    expect(await tap.evaluate(() => document.activeElement?.tagName)).not.toBe("TEXTAREA");
    await phone.close();
  });

  test("waits while the visitor reads: a scroll starts the quiet stretch again", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await running(page);
    const log = page.locator('[data-window] [role="log"]');
    await page.clock.fastForward(30_000);
    // Scrolled, and the page told so: the scroll event comes with the next frame, after scrollTo returns.
    await page.evaluate(
      () =>
        new Promise((told) => {
          window.addEventListener("scroll", told, { once: true });
          window.scrollTo(0, 300);
        }),
    );
    await page.clock.fastForward(20_000);
    await expect(log).not.toContainText("Still there?");
    await page.clock.fastForward(30_000);
    await expect(log).toContainText("Still there?");
  });

  test("never nudges after a conversation, through a reload too", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    const win = page.locator("[data-window]");
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("what is your process?");
    await field.press("Enter");
    await page.clock.fastForward(3_000);
    await expect(win.locator('[role="log"]')).toContainText("Systematically.");
    await page.reload();
    await running(page);
    await page.clock.fastForward(60_000);
    await expect(win.locator('[role="log"]')).toContainText("Systematically.");
    await expect(win.locator('[role="log"]')).not.toContainText("Still there?");
  });

  test("never nudges a visitor who has typed, or whose window is closed", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    const win = page.locator("[data-window]");
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("hi");
    await field.press("Enter");
    await page.clock.fastForward(60_000);
    await expect(win.locator('[role="log"]')).not.toContainText("Still there?");

    const other = await page.context().newPage();
    await other.clock.install();
    await other.goto("/");
    await running(other);
    const win2 = other.locator("[data-window]");
    await win2.getByRole("button", { name: "Close", exact: true }).click();
    await other.clock.fastForward(60_000);
    await other.getByRole("button", { name: /^Open the terminal/ }).click();
    await other.clock.fastForward(1_000);
    await expect(win2).toBeVisible();
    await expect(win2.locator('[role="log"]')).not.toContainText("Still there?");
  });
});

test.describe("the suggestions", () => {
  test("each one the prompt types fits on its line, on a phone too", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/");
    const ghost = page.locator('[data-window] form [aria-hidden="true"]').first();
    await expect(ghost).toBeVisible();
    // The suggestion is drawn over the field on one line that never wraps: a long one would run past its edge.
    const long = await ghost.evaluate((el, list) =>
      list.filter((words) => {
        // A copy over the real one, in its place and style, holding each suggestion in turn, its cursor after it.
        // (Between two suggestions the real one holds no text at all: the copy's is made afresh.)
        const copy = el.cloneNode(true) as HTMLElement;
        for (const n of [...copy.childNodes]) if (n.nodeType === Node.TEXT_NODE) n.remove();
        copy.prepend(document.createTextNode(words));
        el.parentElement!.append(copy);
        const over = copy.scrollWidth > copy.clientWidth;
        copy.remove();
        return over;
      }),
    [...SUGGESTIONS]);
    expect(long).toEqual([]);
  });
});

test.describe("the weather", () => {
  const ask = async (page: import("@playwright/test").Page, line: string) => {
    const field = page.locator("[data-window]").getByRole("textbox", { name: /Ask a question/ });
    await field.fill(line);
    await field.press("Enter");
  };

  test("says what it's like in London from the site's own reading, and credits where it comes from", async ({ page }) => {
    await page.route("**/api/weather.php", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ t: 8, code: 61, day: true }) }),
    );
    await page.goto("/");
    await ask(page, "what's the weather in london?");
    const win = page.locator("[data-window]");
    await expect(win.locator('[role="log"]')).toContainText("It’s 8°C and raining in London: good weather for staying in and building things.");
    await expect(win.getByRole("link", { name: /^Weather by Open-Meteo/ })).toHaveAttribute("href", "https://open-meteo.com/");
  });

  test("says it can't see the sky when there's no reading", async ({ page }) => {
    await page.route("**/api/weather.php", (route) => route.fulfill({ status: 503, body: "" }));
    await page.goto("/");
    await ask(page, "is it raining?");
    await expect(page.locator('[data-window] [role="log"]')).toContainText("I can’t see the London sky from here right now.");
  });

  test("asks only this site for it, never a weather service from the visitor's browser", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", (r) => asked.push(new URL(r.url()).host));
    await page.goto("/");
    await ask(page, "weather");
    // Off the live site there is no handler: the address answers with something else, and the terminal says so.
    await expect(page.locator('[data-window] [role="log"]')).toContainText("I can’t see the London sky from here right now.");
    expect([...new Set(asked)]).toEqual(["localhost:4321"]);
  });
});

test.describe("the clock", () => {
  test("answers the time and the date by the UK's clock, read when it answers", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-17T16:48:00Z"));
    await page.goto("/");
    const field = page.locator("[data-window]").getByRole("textbox", { name: /Ask a question/ });
    for (const line of ["date", "what time is it?"]) {
      await field.fill(line);
      await field.press("Enter");
    }
    await expect(page.locator('[data-window] [role="log"]').getByText("It’s 16:48 on Thursday 17 December 2026, UK time.")).toHaveCount(2);
  });
});

test.describe("the question log", () => {
  const NOTICE = "Questions are kept to improve the answers, never who asked.";

  test("the terminal says what it keeps before anyone types, and its prompt is described by it", async ({ page }) => {
    await page.goto("/");
    const win = page.locator("[data-window]");
    await expect(win.getByText(NOTICE)).toBeVisible();
    await expect(win.getByRole("textbox", { name: /Ask a question/ })).toHaveAccessibleDescription(NOTICE);
    // On one line, as the tip above it, and with the status line still in view: nothing in the window scrolls yet.
    const lines = await win.getByText(NOTICE).evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
    expect(lines).toBe(1);
    // Inside the window, that is: its frame's resize grips reach a few pixels past its edge by design.
    const body = await win.locator("textarea").evaluate((el) => {
      let b: Element | null = el;
      while (b && !b.hasAttribute("data-window") && b.scrollHeight <= b.clientHeight + 1) b = b.parentElement;
      return !b || b.hasAttribute("data-window") ? 0 : b.scrollHeight - b.clientHeight;
    });
    expect(body).toBe(0);
  });

  test("nothing is sent from anywhere but the live site", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/asked")) sent.push(r.url());
    });
    await page.goto("/");
    const win = page.locator("[data-window]");
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("what is your process?");
    await field.press("Enter");
    await expect(win.getByRole("log")).toContainText("what is your process?");
    await page.waitForTimeout(300);
    expect(sent).toEqual([]);
  });

  test("on the live site each question goes with the answer it got, without the asker's details, and the message form's never", async ({ page }) => {
    // The built site, served under the live address: nothing reaches the real server.
    const posted: { q: string | null; a: string | null; type?: string }[] = [];
    await page.route("https://tasos.outboxed.net/**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/asked.php") {
        const body = new URLSearchParams(route.request().postData() ?? "");
        posted.push({ q: body.get("q"), a: body.get("a"), type: route.request().headers()["content-type"] });
        return route.fulfill({ status: 204 });
      }
      if (url.pathname.startsWith("/api/")) return route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
      await route.fulfill({ response: await route.fetch({ url: `http://localhost:4321${url.pathname}${url.search}` }) });
    });
    await page.goto("https://tasos.outboxed.net/");
    const win = page.locator("[data-window]");
    const field = win.getByRole("textbox", { name: /Ask a question/ });
    await field.fill("what is your process? write to ada@lovelace.invalid");
    await field.press("Enter");
    await expect.poll(() => posted.length).toBe(1);
    expect(posted[0]).toMatchObject({ q: "what is your process? write to [email]", a: "process" });
    expect(posted[0].type).toMatch(/^application\/x-www-form-urlencoded/);
    // The message form's answers are never sent to the log: only the word that opened it.
    await field.fill("message");
    await field.press("Enter");
    await expect.poll(() => posted.length).toBe(2);
    expect(posted[1]).toMatchObject({ q: "message", a: "cmd:contact" });
    await expect(win.getByRole("group", { name: /What’s it about\?/ })).toBeVisible();
    await page.keyboard.press("a");
    const message = win.getByRole("textbox", { name: "What would you like to say?" });
    await message.fill("We're hiring a design engineer");
    await message.press("Enter");
    const name = win.getByRole("textbox", { name: "What’s your name?" });
    await name.fill("Grace");
    await name.press("Enter");
    await expect(win.getByRole("textbox", { name: "And your email, so I can reply?" })).toBeVisible();
    await page.waitForTimeout(300);
    expect(posted).toHaveLength(2);
  });
});

test.describe("the home page as you scroll", () => {
  for (const [width, height] of [
    [1440, 900],
    [375, 812],
  ] as const)
    test(`the work comes up over the hero, which keeps still under it, and never shows below it (${width}px)`, async ({ page }) => {
      // The owner: "on the home page when i scroll i would like the main to come up covering the hero."
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const hero = page.locator("main > header");
      const work = page.locator("#work");
      const hero0 = (await hero.boundingBox())!;
      const work0 = (await work.boundingBox())!;
      await page.evaluate(() => window.scrollTo(0, 240));
      await expect.poll(async () => Math.round((await work.boundingBox())!.y)).toBe(Math.round(work0.y - 240));
      expect(Math.round((await hero.boundingBox())!.y)).toBe(Math.round(hero0.y));
      // In front: where the work now lies over the hero, a point is the work's, not the portrait's.
      const front = await page.evaluate(
        ([x, y]) => {
          document.querySelector<HTMLElement>("[data-window]")?.style.setProperty("visibility", "hidden");
          return !!document.elementFromPoint(x, y)?.closest("#work");
        },
        [width - 24, work0.y - 240 + 8] as const,
      );
      expect(front).toBe(true);
      // And it hides what it covers: its ground is solid, the page's own, light and dark, whether the terminal agrees or not.
      for (const [theme, matches] of [["light", false], ["light", true], ["dark", false], ["dark", true]] as const) {
        const ground = await page.evaluate(
          ([theme, matches]) => {
            const html = document.documentElement;
            html.dataset.theme = theme;
            if (matches) html.dataset.terminal = "matches";
            else delete html.dataset.terminal;
            return getComputedStyle(document.querySelector("#work")!).backgroundColor;
          },
          [theme, matches] as const,
        );
        expect(ground, `${theme}, ${matches ? "the terminal agreeing" : "the terminal its opposite"}`).toBe(theme === "light" ? "rgb(255, 255, 255)" : "rgb(24, 24, 24)");
      }
      // At the end of the page the hero is behind the work, never below it.
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const heroEnd = (await hero.boundingBox())!;
      const workEnd = (await work.boundingBox())!;
      expect(heroEnd.y + heroEnd.height).toBeLessThanOrEqual(workEnd.y + workEnd.height + 1);
    });

  // The owner's yes to the preview (18 Dec): as the work comes up, the hero eases back into the work's ground, in CSS
  // alone, driven by the page's scroll.
  const easing = (page: import("@playwright/test").Page) =>
    page.evaluate(() => {
      const hero = document.querySelector("main > header")!;
      const frame = hero.querySelector<HTMLElement>("figure > div")!;
      const veil = getComputedStyle(hero, "::after");
      const t = getComputedStyle(frame).transform;
      const m = new DOMMatrix(t === "none" ? undefined : t);
      return {
        veil: veil.content === "none" ? 0 : Number(veil.opacity),
        colour: veil.backgroundColor,
        work: getComputedStyle(document.querySelector("#work")!).backgroundColor,
        scale: m.a,
        drift: m.f / frame.offsetHeight,
      };
    });
  const scrollTo = (page: import("@playwright/test").Page, y: number) => page.evaluate((y) => window.scrollTo(0, y), y);
  const heroSpan = (page: import("@playwright/test").Page) => page.locator("main > header").evaluate((h) => h.getBoundingClientRect().height);

  test("as the work comes up, the hero eases back: a veil in the work's ground fades in, and the portrait drifts up and shrinks a little", async ({ page }) => {
    await page.goto("/");
    const span = await heroSpan(page);
    for (const theme of ["light", "dark"]) {
      if (theme === "dark") await page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" }).click();
      for (const f of [0, 0.5, 1]) {
        await scrollTo(page, Math.round(span * f));
        await expect.poll(async () => (await easing(page)).veil, `${theme}, ${f} of the way`).toBeCloseTo(f, 1);
        const e = await easing(page);
        expect(e.scale, `${theme}, ${f} of the way`).toBeCloseTo(1 - 0.06 * f, 2);
        expect(e.drift, `${theme}, ${f} of the way`).toBeCloseTo(-0.12 * f, 2);
        // The veil is the work's own ground, so the hero eases back into the work as the work covers it.
        if (f > 0) expect(e.colour, theme).toBe(e.work);
      }
      await scrollTo(page, 0);
    }
  });

  test("with motion turned down, the hero keeps still under the work: no veil, no drift", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await scrollTo(page, Math.round(await heroSpan(page)));
    await page.waitForTimeout(200);
    expect(await easing(page)).toMatchObject({ veil: 0, scale: 1, drift: 0 });
  });

  test("the hero's veil stays under the terminal and the work, and takes no click", async ({ page }) => {
    await page.goto("/");
    const span = await heroSpan(page);
    for (const f of [0.5, 1]) {
      await scrollTo(page, Math.round(span * f));
      await expect.poll(async () => (await easing(page)).veil, `${f} of the way`).toBeCloseTo(f, 1);
      const hit = await page.evaluate(() => {
        const win = document.querySelector("[data-window]")!.getBoundingClientRect();
        const work = document.querySelector("#work")!.getBoundingClientRect();
        const atWindow = document.elementFromPoint(win.x + win.width / 2, win.y + win.height / 2);
        // Just inside the work's top edge, at the far side from the window.
        const atWork = document.elementFromPoint(work.right - 24, Math.max(work.top, 0) + 8);
        return {
          window: !!atWindow?.closest("[data-window]"),
          work: !!atWork?.closest("#work"),
          click: getComputedStyle(document.querySelector("main > header")!, "::after").pointerEvents,
        };
      });
      expect(hit, `${f} of the way`).toEqual({ window: true, work: true, click: "none" });
    }
  });
});

test.describe("hero word-portrait", () => {
  const pixels = (page: import("@playwright/test").Page) =>
    page.locator("main header canvas").evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 97) sum = (sum + d[i] * (i % 251)) % 1e9;
      return sum;
    });

  test("says who Tasos is in the new words, beside the portrait", async ({ page }) => {
    await page.goto("/");
    // Its first words follow the visitor's time of day ("the greeting", below).
    await expect(page.locator("h1")).toHaveText(
      /^(Hello!|Good (morning|afternoon|evening)!) I’m an AI-first Design Engineer and the founder of Outboxed\. I bridge design and development with a systematic approach to Form & Function\.$/,
    );
    await expect(page.getByRole("img", { name: /Portrait of Tasos Koutsofavas drawn in the words/ })).toBeVisible();
  });

  for (const width of [375, 1024, 1470]) {
    test(`draws on the canvas and hides the still after the first frame, with no errors (${width}px)`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const fig = page.locator("main header figure");
      await expect(fig).toHaveAttribute("data-drawn", "");
      await expect(fig.locator("img")).toBeHidden();
      const box = (await fig.locator("canvas").boundingBox())!;
      expect(box.width).toBeGreaterThan(width < 992 ? width * 0.7 : 380);
      expect(Math.abs(box.height - box.width)).toBeLessThan(4);
      expect(errors).toEqual([]);
    });
  }

  for (const width of [375, 1470]) {
    test(`the portrait fills the hero, light, to the right on wide screens and centred on phones, with no key (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const hero = page.locator("main > header");
      await expect(hero.locator("figure ul, figure [data-cat]")).toHaveCount(0);
      await expect(hero.locator("figure")).toHaveAttribute("data-drawn", "");
      const c = (await hero.locator("canvas").boundingBox())!;
      // Wide: set to the right, the window to its left. Phones: centred, so the face is not cut by the screen's edge.
      if (width >= 992) {
        expect(c.x + c.width / 2).toBeGreaterThan(width / 2);
        const win = (await page.locator("[data-window]").boundingBox())!;
        expect(win.x + win.width).toBeLessThan(c.x + c.width / 2);
      } else expect(Math.abs(c.x + c.width / 2 - width / 2)).toBeLessThan(2);
      const h = (await hero.boundingBox())!;
      expect(c.height).toBeGreaterThanOrEqual(h.height - 1);
      // At rest at the strength the owner set (60%, 19 Dec 2026, up from 40%): the darkest letters are 60% ink, and
      // none is darker.
      await page.waitForTimeout(1800);
      await page.mouse.move(0, 0);
      const darkest = await hero.locator("canvas").evaluate((cv: HTMLCanvasElement) => {
        const d = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data;
        let min = 255;
        for (let i = 0; i < d.length; i += 4) min = Math.min(min, (d[i] + d[i + 1] + d[i + 2]) / 3);
        return min;
      });
      expect(darkest).toBeGreaterThanOrEqual(95);
      expect(darkest).toBeLessThanOrEqual(110);
    });
  }

  test("its still picture is the portrait as the canvas draws it at rest: the same letters, weight and strength", async ({ page }) => {
    // The still stands in for the canvas before its first frame, and without JavaScript; at rest, under reduced
    // motion, the canvas draws one frame that is what the still should show.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("main header figure")).toHaveAttribute("data-drawn", "");
    await page.evaluate(() => document.fonts.load('400 16px "JetBrains Mono"'));
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    // The ink each puts on every part of the square, in a 16 × 16 grid: the canvas's own pixels, and the still's as the
    // page shows them (at its opacity over the white page, into which it is multiplied).
    const { gap, ink } = await page.locator("main header figure").evaluate(async (fig) => {
      const c = fig.querySelector("canvas")!;
      const img = fig.querySelector("img")!;
      await img.decode();
      const n = c.width;
      const o = document.createElement("canvas");
      o.width = n;
      o.height = n;
      const g = o.getContext("2d")!;
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, n, n);
      g.globalAlpha = Number(getComputedStyle(img).opacity);
      g.drawImage(img, 0, 0, n, n);
      const grid = (d: Uint8ClampedArray) => {
        const cells = new Array(256).fill(0);
        for (let i = 0; i < d.length; i += 4) {
          const p = i / 4;
          const cell = Math.min(15, Math.floor(((p % n) / n) * 16)) * 16 + Math.min(15, Math.floor((Math.floor(p / n) / n) * 16));
          cells[cell] += 255 - (d[i] + d[i + 1] + d[i + 2]) / 3;
        }
        return cells.map((v) => v / ((n * n) / 256));
      };
      const a = grid(c.getContext("2d")!.getImageData(0, 0, n, n).data);
      const b = grid(g.getImageData(0, 0, n, n).data);
      const ink = a.reduce((x, y) => x + y, 0) / 256;
      return { gap: a.reduce((x, v, i) => x + Math.abs(v - b[i]), 0) / 256, ink };
    });
    // On average each part of the still is within a tenth of the canvas's ink there.
    expect(gap / ink, `gap ${gap.toFixed(2)}, ink ${ink.toFixed(2)}`).toBeLessThan(0.1);
  });

  test("without JavaScript shows the still portrait at its full size", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1470, height: 900 } });
    const page = await ctx.newPage();
    await page.goto("/");
    const still = page.locator("main header figure img");
    await expect(still).toBeVisible();
    await expect(still).toHaveJSProperty("complete", true);
    const box = (await still.boundingBox())!;
    expect(box.width).toBeGreaterThan(500);
    expect(Math.abs(box.height - box.width)).toBeLessThan(2);
    await ctx.close();
  });

  test("under reduced motion draws one still frame that stays the same", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1470, height: 900 });
    await page.goto("/");
    await expect(page.locator("main header figure")).toHaveAttribute("data-drawn", "");
    // The engine redraws once JetBrains Mono has loaded; let that happen before the still frame is compared.
    await page.evaluate(() => Promise.all(["400", "500", "700", "800"].map((w) => document.fonts.load(`${w} 16px "JetBrains Mono"`))));
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const a = await pixels(page);
    await page.waitForTimeout(1000);
    expect(await pixels(page)).toBe(a);
  });

  // The home page sets the hero window in Terminal's own regular weight, so medium is shown on the style guide.
  test("follows the page into dark mode and back while it is open, as the rest of the page does", async ({ page }) => {
    await page.goto("/");
    const dark = page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" });
    await expect(page.locator("main header figure")).toHaveAttribute("data-drawn", "");
    const corner = () =>
      page.locator("main header canvas").evaluate((c: HTMLCanvasElement) => Array.from(c.getContext("2d")!.getImageData(2, 2, 1, 1).data.slice(0, 3)));
    await expect.poll(corner).toEqual([255, 255, 255]);
    await dark.click();
    await expect.poll(corner).toEqual([24, 24, 24]);
    await dark.click();
    await expect.poll(corner).toEqual([255, 255, 255]);
  });

  test("before it draws, its still picture sits in the page's own colour in either mode, with no box around it", async ({ page }) => {
    await page.goto("/");
    for (const [scheme, blend] of [["light", "multiply"], ["dark", "screen"]] as const) {
      await page.evaluate((theme) => localStorage.setItem("theme", theme), scheme);
      await page.reload();
      expect(await page.locator("main header figure img").evaluate((i) => getComputedStyle(i).mixBlendMode)).toBe(blend);
    }
  });

  test("draws in self-hosted JetBrains Mono, in the three weights the style guide lists, each shown in itself", async ({ page }) => {
    const fonts: string[] = [];
    page.on("response", (r) => r.url().includes("/fonts/") && r.ok() && fonts.push(r.url().split("/").pop()!));
    await page.goto("/design-system/");
    const weights = Object.values(tokens.weight).map(String);
    expect(weights).toEqual(["300", "400", "700"]);
    await expect
      .poll(() => page.evaluate((ws) => ws.map((w) => document.fonts.check(`${w} 16px "JetBrains Mono"`)), weights))
      .toEqual([true, true, true]);
    await expect.poll(() => [...new Set(fonts)].sort()).toEqual(weights.map((w) => `jetbrains-mono-latin-${w}.woff2`));
  });

  test("draws every letter at one weight, JetBrains Mono Regular on the light page and Light in dark mode, never bold or outlined", async ({ page }) => {
    // Every font a canvas is given, with the mode the page was in at that moment, and every outline one draws, from the
    // page's first script on. The portrait is the site's one canvas. Each font is checked against its own mode: the
    // canvas may build its letters again in the Regular just before the switch (its size settling, a font loading),
    // which is right, and a record cleared before the switch would keep that and fail (issue #13).
    await page.addInitScript(() => {
      const w = window as unknown as { canvasFonts: string[]; canvasStrokes: number };
      w.canvasFonts = [];
      w.canvasStrokes = 0;
      const proto = CanvasRenderingContext2D.prototype;
      const font = Object.getOwnPropertyDescriptor(proto, "font")!;
      Object.defineProperty(proto, "font", {
        ...font,
        set(v: string) {
          w.canvasFonts.push(`${document.documentElement.dataset.theme === "dark" ? "dark" : "light"} ${v}`);
          font.set!.call(this, v);
        },
      });
      const stroke = proto.strokeText;
      proto.strokeText = function (this: CanvasRenderingContext2D, ...args: Parameters<CanvasRenderingContext2D["strokeText"]>) {
        w.canvasStrokes++;
        return stroke.apply(this, args);
      };
    });
    // The weights the canvas was given while the page was light, or dark.
    const weights = (mode: "light" | "dark") =>
      page.evaluate(
        (mode) => [
          ...new Set(
            (window as unknown as { canvasFonts: string[] }).canvasFonts.filter((f) => f.startsWith(`${mode} `)).map((f) => f.split(" ")[1]),
          ),
        ],
        mode,
      );
    // A face that has loaded, not one merely declared: without it the canvas draws in another weight or font.
    const loaded = (weight: string) =>
      page.evaluate(
        (weight) => Array.from(document.fonts).some((f) => f.family.replace(/"/g, "") === "JetBrains Mono" && f.weight === weight && f.status === "loaded"),
        weight,
      );
    await page.goto("/");
    await expect(page.locator("main header figure")).toHaveAttribute("data-drawn", "");
    await expect.poll(() => loaded("400")).toBe(true);
    await expect.poll(() => weights("light")).toEqual(["400"]);
    expect(await weights("dark")).toEqual([]);
    // The moon, while the page is open: drawn again in the Light, once that has loaded.
    await page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" }).click();
    await expect.poll(() => loaded("300")).toBe(true);
    await expect.poll(() => weights("dark")).toEqual(["300"]);
    expect(await weights("light")).toEqual(["400"]);
    expect(await page.evaluate(() => (window as unknown as { canvasStrokes: number }).canvasStrokes)).toBe(0);
  });

  test("under the pointer the words around it take the site's colours, one for each kind of word; at rest it is one colour", async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 900 });
    const canvas = page.locator("main header canvas");
    // Every pixel in a colour, by the site's colour its hue is nearest (cyan is the action's), and how far from the
    // pointer the farthest of the five kinds' colours is.
    const colours = (at: { x: number; y: number } | null) =>
      canvas.evaluate((c: HTMLCanvasElement, at) => {
        const hue = (r: number, g: number, b: number) => {
          const max = Math.max(r, g, b);
          const span = max - Math.min(r, g, b);
          const h = max === r ? (g - b) / span : max === g ? 2 + (b - r) / span : 4 + (r - g) / span;
          return (h * 60 + 360) % 360;
        };
        const cs = getComputedStyle(c);
        const site = ["purple", "green", "yellow", "blue", "pink", "cyan"].map((n) => {
          const v = cs.getPropertyValue(n === "cyan" ? "--action" : `--ansi-${n}`).trim();
          return [n, hue(...([1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number]))] as const;
        });
        const per = c.width / c.getBoundingClientRect().width;
        const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
        const count: Record<string, number> = {};
        let far = 0;
        for (let i = 0; i < d.length; i += 4) {
          const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
          if (Math.max(r, g, b) - Math.min(r, g, b) < 48) continue;
          const h = hue(r, g, b);
          let name = "";
          let gap = 30;
          for (const [n, sh] of site) {
            const dh = Math.min(Math.abs(h - sh), 360 - Math.abs(h - sh));
            if (dh < gap) [gap, name] = [dh, n];
          }
          if (!name) continue;
          count[name] = (count[name] ?? 0) + 1;
          if (at && name !== "cyan") {
            const p = i / 4;
            far = Math.max(far, Math.hypot((p % c.width) / per - at.x, Math.floor(p / c.width) / per - at.y));
          }
        }
        return { count, far, reach: Math.max(70, c.getBoundingClientRect().width * 0.17) };
      }, at);
    for (const theme of ["light", "dark"] as const) {
      await page.goto("/");
      await page.evaluate((t) => localStorage.setItem("theme", t), theme);
      await page.reload();
      await expect(page.locator("main header figure")).toHaveAttribute("data-drawn", "");
      await page.waitForTimeout(1600); // past the intro
      await page.mouse.move(0, 0);
      expect((await colours(null)).count, `${theme}, at rest`).toEqual({});
      const box = (await canvas.boundingBox())!;
      const at = { x: box.width * 0.5 + 4, y: box.height * 0.6 + 2 };
      await page.mouse.move(box.x + at.x - 4, box.y + at.y - 2);
      await page.mouse.move(box.x + at.x, box.y + at.y);
      await page.waitForTimeout(700);
      const { count, far, reach } = await colours(at);
      // At least three of the five colours around the pointer (its circle holds a few words), and only around it.
      const shown = ["purple", "green", "yellow", "blue", "pink"].filter((n) => (count[n] ?? 0) > 40);
      expect(shown.length, `${theme}: ${JSON.stringify(count)}`).toBeGreaterThanOrEqual(3);
      expect(far, theme).toBeLessThan(reach * 1.2);
    }
  });

  test("Reveal: the word under the pointer turns the action colour, in its letters, with no block behind it", async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 900 });
    await page.goto("/");
    const canvas = page.locator("main header canvas");
    await expect(page.locator("main header figure")).toHaveAttribute("data-drawn", "");
    await page.waitForTimeout(1600); // past the intro
    const box = (await canvas.boundingBox())!;
    const [x, y] = [box.x + box.width * 0.5, box.y + box.height * 0.6];
    await page.mouse.move(x, y);
    await page.mouse.move(x + 4, y + 2);
    await page.waitForTimeout(400);
    const hot = await canvas.evaluate((c: HTMLCanvasElement) => {
      const want = getComputedStyle(c).getPropertyValue("--action").trim();
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(want.slice(i, i + 2), 16));
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let i = 0; i < d.length; i += 4) {
        if (Math.abs(d[i] - r) < 24 && Math.abs(d[i + 1] - g) < 24 && Math.abs(d[i + 2] - b) < 24) {
          n++;
          const p = i / 4, px = p % c.width, py = (p / c.width) | 0;
          x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
        }
      }
      return { n, fill: n / Math.max(1, (x1 - x0 + 1) * (y1 - y0 + 1)) };
    });
    expect(hot.n).toBeGreaterThan(30);
    // Letters, not a block: well under half of the word's box is the colour.
    expect(hot.fill).toBeLessThan(0.5);
    await expect(canvas).toHaveCSS("touch-action", "pan-y");
  });
});

test("an unknown address shows the site's own 404 page", async ({ page }) => {
  const res = await page.goto("/no-such-page/");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toContainText("isn’t here");
});

// The owner: type goes full width, like a terminal's, on every page. A block of words reaches its gutter's right edge,
// where a terminal's lines would wrap; pictures, drawings and tables keep their own sizes.
test.describe("type runs the window's full width, as a terminal's does", () => {
  /** The blocks that stop short of their gutter's right edge, and by how much. */
  const short = (page: import("@playwright/test").Page, selector: string) =>
    page.locator(selector).evaluateAll((els) =>
      els
        .map((el) => {
          const g = el.closest(".gutter")!;
          const edge = g.getBoundingClientRect().right - parseFloat(getComputedStyle(g).paddingRight);
          return { text: (el.textContent ?? "").trim().slice(0, 32), by: Math.round(edge - el.getBoundingClientRect().right) };
        })
        .filter((b) => b.by > 1),
    );

  for (const [what, path, selector] of [
    ["the CV's summary and each role's lines", "/cv/", "main header > p, section[aria-labelledby='experience'] li li"],
    ["a case study's header and sections", "/work/voy/", "main article header > p, main article section > p, main article section > ul > li"],
    ["the style guide's words", "/design-system/", "main header > p, main section > p"],
    ["the word-ASCII page's words", "/word-ascii/", "main header > p, main section > p, main section:not([aria-labelledby='examples']) > ul > li"],
  ] as const) {
    test(`${what} wrap at the window's edge`, async ({ page }) => {
      await page.goto(path);
      expect(await page.locator(selector).count()).toBeGreaterThan(2);
      expect(await short(page, selector)).toEqual([]);
    });
  }

  test("the work list's lines wrap at the window's edge", async ({ page }) => {
    await page.goto("/");
    await page.locator("#work").getByRole("button", { name: "List" }).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.workView)).toBe("list");
    expect(await short(page, "#work li > p")).toEqual([]);
  });

  test("the terminal, zoomed to full screen, wraps its lines at its own edge", async ({ page }) => {
    await page.goto("/");
    await page.locator("[data-window]").getByRole("button", { name: "Full screen" }).click();
    await expect(page.locator("[data-window]").getByRole("button", { name: "Exit full screen" })).toBeVisible();
    const by = await page.locator("[data-window] [data-body] > *").evaluateAll((els) => {
      const body = els[0].parentElement!;
      const edge = body.getBoundingClientRect().right - parseFloat(getComputedStyle(body).paddingRight);
      return els.map((e) => Math.round(edge - e.getBoundingClientRect().right));
    });
    expect(by.length).toBeGreaterThan(1);
    for (const b of by) expect(b).toBeLessThanOrEqual(1);
  });
});

test.describe("layout", () => {
  test.use({ viewport: { width: 1470, height: 900 } });

  for (const path of ["/work/voy/", "/work/booking-engine/", "/work/euroglass/", "/work/voy-webflow/"]) {
    test(`a work page's blocks share one edge on ${path}, the window's, on the dark band and under it`, async ({ page }) => {
      await page.goto(path);
      const boxes = await page.evaluate(() => {
        const rect = (el: Element) => el.getBoundingClientRect();
        const blocks = Array.from(
          document.querySelectorAll(
            "main article [data-band] > header, main article [data-band] > figure, main article [data-band] ~ div > div > section, main article [data-band] ~ div > div > figure",
          ),
        ).map((el) => ({ tag: el.tagName, left: rect(el).left, right: rect(el).right }));
        const gutter = document.querySelector("main article [data-band]")!;
        const edge = rect(gutter).right - parseFloat(getComputedStyle(gutter).paddingRight);
        return { blocks, edge };
      });
      const [head, ...rest] = boxes.blocks;
      expect(head.tag).toBe("HEADER");
      expect(rest.length).toBeGreaterThanOrEqual(4);
      // One edge for every block, the gutter's: the page runs the window's full width, as a terminal's lines do.
      expect(Math.abs(head.right - boxes.edge)).toBeLessThanOrEqual(1);
      for (const b of rest) {
        expect(Math.abs(b.left - head.left), `${b.tag} left edge`).toBeLessThanOrEqual(1);
        expect(Math.abs(b.right - head.right), `${b.tag} right edge`).toBeLessThanOrEqual(1);
      }
    });
  }

  test("the next link sits close to the footer", async ({ page }) => {
    await page.goto("/work/voy/");
    const next = await page.getByRole("navigation", { name: "Case studies" }).getByRole("link").boundingBox();
    const footer = await page.locator("footer").last().boundingBox();
    expect(footer!.y - (next!.y + next!.height)).toBeLessThanOrEqual(200);
  });

  for (const width of [320, 360, 375]) {
    test(`the title bar's links fit a ${width}px phone in one row, apart, with full-size tap areas`, async ({ page }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto("/");
      const boxes = await page
        .getByRole("navigation", { name: "Main" })
        .getByRole("link")
        .evaluateAll((as) => as.map((a) => a.getBoundingClientRect().toJSON() as DOMRect));
      expect(boxes.map((b) => b.height >= 44)).toEqual(boxes.map(() => true));
      expect(boxes.map((b) => Math.round(b.y))).toEqual(boxes.map(() => Math.round(boxes[0].y)));
      for (let i = 1; i < boxes.length; i++) expect(boxes[i].x - boxes[i - 1].right).toBeGreaterThanOrEqual(8);
      expect(boxes[boxes.length - 1].right).toBeLessThanOrEqual(width - 12);
    });
  }
});


// From the /ui-ux-pro-max audit, 2026-12-16.
const rgb = (c: string) => (c.match(/[\d.]+/g) || []).map(Number);
const luminance = ([r, g, b]: number[]) =>
  [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(rgb(a)), luminance(rgb(b))].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

test.describe("ui audit", () => {
  for (const [path, view] of [["/", "cards"], ["/", "list"], ["/work/voy/"], ["/cv/"]] as [string, WorkView?][]) {
    test(`every keyboard focus ring on ${path}${view ? ` (the work as ${view})` : ""} stands out from what is around it`, async ({ page }) => {
      if (view) await choose(page, view);
      await page.goto(path);
      const seen = new Set<string>();
      for (let i = 0; i < 80; i++) {
        await page.keyboard.press("Tab");
        const f = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          if (!el || el === document.body) return null;
          const own = getComputedStyle(el);
          // A card draws its ring with its link's ::after, around the whole card.
          const s = own.outlineStyle === "none" ? getComputedStyle(el, "::after") : own;
          // The ring is drawn outside the element, so it sits on the nearest painted background around it.
          // Blend see-through tints over what is behind them, as the browser paints them.
          const layers: number[][] = [];
          for (let p = el.parentElement; p; p = p.parentElement) {
            const [r, g, b, a = 1] = (getComputedStyle(p).backgroundColor.match(/[\d.]+/g) || []).map(Number);
            if (a > 0) layers.push([r, g, b, a]);
            if (a === 1) break;
          }
          let [r0, g0, b0] = layers.length && layers[layers.length - 1][3] === 1 ? layers.pop()! : [255, 255, 255];
          for (const [r, g, b, a] of layers.reverse()) [r0, g0, b0] = [r * a + r0 * (1 - a), g * a + g0 * (1 - a), b * a + b0 * (1 - a)];
          const bg = `rgb(${Math.round(r0)}, ${Math.round(g0)}, ${Math.round(b0)})`;
          return { id: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30) + "|" + el.outerHTML.length + "|" + Math.round(el.getBoundingClientRect().top + scrollY), style: s.outlineStyle, width: parseFloat(s.outlineWidth), color: s.outlineColor, bg };
        });
        if (!f || seen.has(f.id)) break;
        seen.add(f.id);
        expect(f.style, f.id).not.toBe("none");
        expect(f.width, f.id).toBeGreaterThanOrEqual(2);
        expect(contrast(f.color, f.bg), `${f.id}: ${f.color} on ${f.bg}`).toBeGreaterThanOrEqual(3);
      }
      expect(seen.size).toBeGreaterThan(4);
    });
  }

  for (const width of [320, 375, 390, 1470]) {
    test(`the top bar's links are at least 44px tall to tap at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/work/samothraki/");
      for (const link of await page.locator("header a").all()) {
        const box = (await link.boundingBox())!;
        expect(box.height, await link.innerText()).toBeGreaterThanOrEqual(44);
      }
    });
  }

  test("links listed on their own in a case study are at least 44px tall, and never overlap", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/work/samothraki/");
    const boxes = [];
    for (const link of await page.locator("main section ul a").all()) boxes.push({ name: await link.innerText(), ...(await link.boundingBox())! });
    expect(boxes.length).toBe(3);
    for (const [i, b] of boxes.entries()) {
      expect(b.height, b.name).toBeGreaterThanOrEqual(44);
      if (i) expect(b.y, b.name).toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].height - 0.5);
    }
  });

  for (const path of ["/", "/work/booking-engine/", "/work/samothraki/"]) {
    test(`every picture on ${path} declares its size, so nothing jumps as it loads`, async ({ page }) => {
      await page.goto(path);
      const imgs = await page.locator("main img").evaluateAll((list) =>
        list.map((i) => ({ src: (i as HTMLImageElement).getAttribute("src"), w: Number(i.getAttribute("width")), h: Number(i.getAttribute("height")) })),
      );
      // The home page's list has no pictures: its one picture is the portrait's still.
      expect(imgs.length).toBeGreaterThan(path === "/" ? 0 : 1);
      for (const img of imgs) {
        expect(img.w, img.src!).toBeGreaterThan(0);
        expect(img.h, img.src!).toBeGreaterThan(0);
        const natural = await page.evaluate(async (src) => {
          const i = new Image(); i.src = src!; await i.decode(); return i.naturalWidth / i.naturalHeight;
        }, img.src);
        expect(Math.abs(img.w / img.h - natural), img.src!).toBeLessThan(0.01);
      }
    });
  }

  for (const [path, name, value] of [["/", "Tasos:", "page"], ["/work/", "Work", "page"], ["/work/voy/", "Work", "true"], ["/cv/", "CV", "page"], ["/design-system/", "System", "page"]] as const) {
    test(`the top bar marks where you are on ${path}`, async ({ page }) => {
      await page.goto(path);
      const nav = page.getByRole("navigation", { name: "Main" });
      const current = nav.getByRole("link", { name, exact: true });
      await expect(current).toHaveAttribute("aria-current", value);
      expect(await current.evaluate((a) => getComputedStyle(a).textDecorationLine)).toContain("underline");
      expect(await nav.locator("a[aria-current]").count()).toBe(1);
    });
  }

  test("the 404 page marks nothing as current", async ({ page }) => {
    await page.goto("/nowhere/");
    expect(await page.locator("header a[aria-current]").count()).toBe(0);
  });

  // The title is the page's path, as a shell's is: a section's, a project's inside Work, and the Word-ASCII skill's
  // own, a page of its own that no section of the nav marks.
  for (const [path, title] of [["/", "~"], ["/work/", "~/work"], ["/work/voy/", "~/work"], ["/cv/", "~/cv"], ["/design-system/", "~/system"], ["/word-ascii/", "~/word-ascii"]] as const) {
    test(`the title bar names ${path} ${title}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("[data-navbar]")).toContainText(`${title} — zsh`);
      if (path === "/word-ascii/") expect(await page.locator("[data-navbar] a[aria-current]").count()).toBe(0);
    });
  }

  for (const path of ["/work/voy/"]) {
    // The owner: type runs the window's full width, as a terminal's does; a drawing's words wrap where the page's do.
    test(`text in the drawings on ${path} runs the window's full width, as the page's does`, async ({ page }) => {
      await page.setViewportSize({ width: 1470, height: 900 });
      await page.goto(path);
      // A drawing's own words, its lead and caption: the words inside a drawn card keep to the drawing.
      const lines = await page.locator("[data-drawing] > p").evaluateAll((ps) =>
        ps.map((p) => {
          const g = p.closest(".gutter")!;
          const edge = g.getBoundingClientRect().right - parseFloat(getComputedStyle(g).paddingRight);
          return { text: (p.textContent || "").slice(0, 30), by: Math.round(edge - p.getBoundingClientRect().right) };
        }),
      );
      expect(lines.length).toBeGreaterThan(0);
      for (const l of lines) expect(l.by, l.text).toBeLessThanOrEqual(1);
    });
  }

  test("nothing in the drawings looks like one of the site's real pill buttons", async ({ page }) => {
    await page.goto("/work/voy/");
    const pill = await page.locator("header a").last().evaluate((a) => getComputedStyle(a).borderTopLeftRadius);
    const lookalikes = await page.locator("[data-drawing] *").evaluateAll((els, pillRadius) =>
      els.filter((el) => {
        const s = getComputedStyle(el);
        const action = "rgb(29, 115, 116)";
        return s.borderTopLeftRadius === pillRadius && ((parseFloat(s.borderTopWidth) >= 2 && s.borderTopColor === action) || s.backgroundColor === action);
      }).map((el) => (el.textContent || "").trim()),
    pill);
    expect(lookalikes).toEqual([]);
  });
});

test.describe("diagram language", () => {
  test("every drawing is a terminal window: its lights and title in the bar, each box a small window with its lights unlit", async ({ page }) => {
    // The owner liked the style guide's drawing of the terminal window, and asked for the diagrams after it.
    for (const path of ["/work/voy/", "/work/booking-engine/"]) {
      await page.goto(path);
      // The diagrams drawn by the engine (src/lib/diagram.ts), whose lines join their boxes.
      const looks = await page.locator("figure[data-drawing]:has(svg g[data-from])").evaluateAll((figs) =>
        figs.map((f) => {
          const title = f.querySelector("h3");
          const lights = title?.parentElement?.querySelectorAll(":scope > span[aria-hidden='true'] > i").length ?? 0;
          const boxes = [...f.querySelectorAll("ol [data-part='box']")].map((b) => ({
            tone: b.getAttribute("data-tone"),
            lights: getComputedStyle(b.querySelector(":scope > span")!, "::before").backgroundColor,
          }));
          return { title: title?.textContent?.trim() ?? "", lights, boxes };
        }),
      );
      expect(looks.length, path).toBeGreaterThan(0);
      for (const look of looks) {
        expect(look.title, path).not.toBe("");
        expect(look.lights, look.title).toBe(3);
        // The box in focus is marked by its outline, not its lights: no drawing's lights are lit.
        for (const b of look.boxes) expect(b.lights, `${look.title}: a ${b.tone} box`).toBe("rgba(0, 0, 0, 0.25)");
      }
    }
  });

  // The owner: lights that do nothing are outlines in the menu's grey. A drawing's lights close nothing, so they're
  // drawn as the title bar's are, in both modes; only the Terminal's, which work, are lit.
  for (const theme of ["light", "dark"] as const) {
    test(`a drawing's lights are outlines in the menu's grey, as the title bar's are (${theme})`, async ({ page }) => {
      for (const [n, path] of ["/work/voy/", "/work/booking-engine/", "/design-system/"].entries()) {
        await page.goto(path);
        const dark = page.locator("[data-navbar]").getByRole("switch", { name: "Dark mode" });
        if (theme === "dark" && n === 0) await dark.click();
        await expect(dark).toHaveAttribute("aria-checked", String(theme === "dark"));
        const lights = await page.evaluate(() => {
          const menu = getComputedStyle(document.querySelector("[data-navbar] nav a:not([aria-current])")!).color;
          return [
            ...[...document.querySelectorAll("figure[data-drawing] h3")].flatMap((h) => [...h.parentElement!.querySelectorAll(":scope > span[aria-hidden='true'] > i")]),
            ...document.querySelectorAll("figure[data-drawing] [data-part='lights'] > i"),
          ].map((i) => {
            const c = getComputedStyle(i);
            // A dark surface drawn in the page (the drawn terminal) has its own muted grey, as the menu has the page's.
            const probe = i.parentElement!.appendChild(document.createElement("b"));
            probe.style.color = "var(--color-muted)";
            const muted = getComputedStyle(probe).color;
            probe.remove();
            const dark = !!i.closest(".on-dark");
            return { fill: c.backgroundColor, line: c.borderTopStyle, width: parseFloat(c.borderTopWidth), colour: c.borderTopColor, size: i.getBoundingClientRect().width, dark, want: dark ? muted : menu };
          });
        });
        expect(lights.filter((l) => !l.dark).length, path).toBeGreaterThan(0);
        expect(lights.length % 3, path).toBe(0);
        for (const light of lights) {
          expect(light.fill, path).toBe("rgba(0, 0, 0, 0)");
          expect(light.line, path).toBe("solid");
          expect(light.width, path).toBeGreaterThanOrEqual(1);
          expect(light.colour, `${path}${light.dark ? ", on a dark surface" : ""}`).toBe(light.want);
          expect(light.size, path).toBe(12);
        }
      }
    });
  }

  test("the two Figma plugins are drawn in the same window as the diagrams: lights and title in the bar, the plugins inside", async ({ page }) => {
    await page.goto("/work/voy/");
    // The window a drawing's title sits in: its frame, the lights beside the title, and what the window holds.
    const window = (name: string) =>
      page.locator(`[data-drawing='${name}'] h3`).evaluate((h) => {
        const bar = h.parentElement!;
        const w = bar.parentElement!;
        const look = getComputedStyle(w);
        return {
          frame: `${look.borderTopLeftRadius}|${look.boxShadow}|${look.backgroundColor}`,
          lights: bar.querySelectorAll(":scope > span[aria-hidden='true'] > i").length,
          holds: [...w.querySelectorAll("h4")].map((t) => t.textContent),
        };
      });
    const plugins = await window("plugins");
    expect(plugins.lights).toBe(3);
    expect(plugins.frame).toBe((await window("figma")).frame);
    expect(plugins.holds).toEqual(["The token plugin", "The page watcher"]);
    // What the plugins are for is said under the window, as a diagram's words are.
    const words = page.locator("[data-drawing='plugins'] > p");
    await expect(words).toContainText("Both work through Linear and GitHub");
  });

  for (const theme of ["light", "dark"]) {
    test(`what it makes is marked in the main colour, its letters and its line, never a fill, in ${theme} mode`, async ({ page }) => {
      // The owner: the mint fill was too much, and outside the style guide and the brand's colours. The guide's rule:
      // highlighting is the colour of the letters, never a block.
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto("/work/voy/");
      const made = page.locator('[data-part="box"][data-tone="outcome"]').first();
      await expect(made).toBeVisible();
      const look = await made.evaluate((b) => {
        const probe = document.createElement("span");
        probe.style.color = "var(--color-action)";
        b.append(probe);
        const blue = getComputedStyle(probe).color;
        probe.remove();
        const s = getComputedStyle(b);
        return { blue, ground: s.backgroundColor, line: s.borderTopColor, name: getComputedStyle(b.querySelector("strong")!).color };
      });
      const step = await page.locator('[data-part="box"][data-tone="step"]').first().evaluate((b) => getComputedStyle(b).backgroundColor);
      expect(look.ground).toBe(step);
      expect(look.line).toBe(look.blue);
      expect(look.name).toBe(look.blue);
    });
  }

  const pages = [
    ["/work/voy/", ["pipeline", "figma", "fix", "loop"]],
    ["/work/booking-engine/", ["money"]],
  ] as const;

  for (const width of [375, 768, 1024, 1470]) {
    test(`boxes and labels keep apart and inside their figure at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const [path, diagrams] of pages) {
        await page.goto(path);
        for (const name of diagrams) {
          const fig = page.locator(`[data-drawing='${name}']`);
          await expect(fig.locator("[data-part='box']").first()).toBeVisible();
          const problems = await fig.evaluate((f) => {
            const out: string[] = [];
            const box = f.getBoundingClientRect();
            const parts = [...f.querySelectorAll("[data-part='box'], [data-part='label']")]
              .map((el) => ({ el, text: (el.textContent || "").slice(0, 24), r: el.getBoundingClientRect() }))
              .filter((p) => p.r.width > 2 && p.r.height > 2);
            for (const p of parts) {
              if (p.r.right > box.right + 0.5 || p.r.left < box.left - 0.5) out.push(`${p.text} leaves the figure`);
            }
            for (let i = 0; i < parts.length; i++) {
              for (let j = i + 1; j < parts.length; j++) {
                // A line's words written inside their own box (stacked) are part of that box.
                if (parts[i].el.contains(parts[j].el) || parts[j].el.contains(parts[i].el)) continue;
                const [a, b] = [parts[i].r, parts[j].r];
                const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                if (x > 1 && y > 1) out.push(`${parts[i].text} overlaps ${parts[j].text}`);
              }
            }
            return out;
          });
          expect(problems, name).toEqual([]);
        }
      }
    });
  }

  for (const width of [375, 768]) {
    test(`when stacked, only the line between two boxes is labelled beside it; other lines' words sit inside their box (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const [path, diagrams] of pages) {
        await page.goto(path);
        for (const name of diagrams) {
          const misplaced = await page.locator(`[data-drawing='${name}']`).evaluate((f) =>
            [...f.querySelectorAll("ol > li")].flatMap((li) => {
              const box = li.querySelector("[data-part='box']")!.getBoundingClientRect();
              return [...li.querySelectorAll<HTMLElement>("[data-place='into'], [data-place='out']")]
                .filter((n) => {
                  const r = n.getBoundingClientRect();
                  return r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom;
                })
                .map((n) => (n.textContent || "").trim());
            }),
          );
          expect(misplaced, name).toEqual([]);
        }
      }
    });
  }

  for (const width of [1024, 1470]) {
    test(`every line starts and ends on its boxes on a wide screen (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const [path, diagrams] of pages) {
        await page.goto(path);
        for (const name of diagrams) {
          const misses = await page.locator(`[data-drawing='${name}']`).evaluate((f) => {
            const out: string[] = [];
            const boxes = [...f.querySelectorAll("ol > li [data-part='box']")].map((m) => m.getBoundingClientRect());
            const wires = [...f.querySelectorAll<SVGGElement>("svg g[data-from]")];
            if (wires.length === 0) out.push("no lines");
            const gap = (pt: DOMPoint, r: DOMRect) => Math.hypot(Math.max(r.left - pt.x, 0, pt.x - r.right), Math.max(r.top - pt.y, 0, pt.y - r.bottom));
            for (const w of wires) {
              const ctm = w.ownerSVGElement!.getScreenCTM()!;
              const starts = [...w.querySelectorAll("path")].map((p) => {
                const [x, y] = p.getAttribute("d")!.match(/^M\s*([\d.-]+)[ ,]([\d.-]+)/)!.slice(1).map(Number);
                return new DOMPoint(x, y).matrixTransform(ctm);
              });
              const [from, to] = [boxes[Number(w.dataset.from)], boxes[Number(w.dataset.to)]];
              const id = `line ${w.dataset.from}→${w.dataset.to}`;
              if (Math.min(...starts.map((p) => gap(p, from))) > 3) out.push(`${id} starts off its box`);
              if (Math.min(...starts.map((p) => gap(p, to))) > 3) out.push(`${id} ends off its box`);
            }
            return out;
          });
          expect(misses, name).toEqual([]);
        }
      }
    });

    test(`every box's words fit inside it (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/work/voy/", "/work/booking-engine/", "/design-system/"]) {
        await page.goto(path);
        const spills = await page.locator("figure[data-drawing] ol > li [data-part='box']").evaluateAll((els) =>
          els.flatMap((el) => {
            const r = el.getBoundingClientRect();
            // A line's words are written in its box but drawn beside the line on a wide board, so they don't count here.
            const words = [...el.querySelectorAll<HTMLElement>("strong, span, li")].filter(
              (w) => w.getClientRects().length && getComputedStyle(w).position !== "absolute" && !w.closest("[data-place]"),
            );
            const out = words.filter((w) => {
              const q = w.getBoundingClientRect();
              return q.width > 1 && (q.left < r.left - 0.5 || q.right > r.right + 0.5 || q.top < r.top - 0.5 || q.bottom > r.bottom + 0.5);
            });
            return out.map((w) => `${(el.querySelector("strong")?.textContent || "").trim()}: ${(w.textContent || "").trim().slice(0, 30)}`);
          }),
        );
        expect(spills, path).toEqual([]);
      }
    });
  }

  test("every step says its kind in words, for screen readers too", async ({ page }) => {
    for (const [path, diagrams] of pages) {
      await page.goto(path);
      for (const name of diagrams) {
        const steps = page.locator(`[data-drawing='${name}'] ol > li`);
        expect(await steps.count(), name).toBeGreaterThan(2);
        const kinds = await steps.evaluateAll((lis) => lis.map((li) => li.querySelector("[data-part='kind']")?.textContent?.trim() ?? ""));
        expect(kinds.filter((k) => !k), name).toEqual([]);
      }
    }
  });

  test("the plugin flows say each step's kind in words too", async ({ page }) => {
    await page.goto("/work/voy/");
    const flows = page.locator("[data-drawing='plugins'] ol");
    await expect(flows).toHaveCount(2);
    const kinds = await flows.evaluateAll((ols) => ols.map((ol) => [...ol.children].map((li) => li.querySelector("[data-part='kind']")?.textContent?.trim() ?? "")));
    expect(kinds).toEqual([["Plugin", "Plugin", "Plugin"], ["Person", "Check"]]);
  });

  for (const width of [375, 1470]) {
    test(`a line that skips the step before says where it comes from (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/work/voy/");
      const approval = page.locator("[data-drawing='fix'] ol > li").last();
      await expect(approval.locator("[data-part='label']")).toContainText(/from Checks/i);
      const from = await approval.locator("[data-part='from']").boundingBox();
      if (width < 960) expect(from!.width).toBeGreaterThan(40);
    });
  }

  test("the terminal looks like a real terminal window", async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 900 });
    await page.goto("/work/voy/");
    const term = page.locator("[data-drawing='skills'] [data-part='terminal']");
    // Its lights close nothing, so they're outlines, as every drawing's are (below).
    const lights = await term.locator("[data-part='lights'] i").evaluateAll((is) => is.map((i) => getComputedStyle(i).backgroundColor));
    expect(lights).toEqual(Array(3).fill("rgba(0, 0, 0, 0)"));
    const [bar, title] = await Promise.all([term.locator("[data-part='bar']").boundingBox(), term.locator("[data-part='title']").boundingBox()]);
    expect(Math.abs(bar!.x + bar!.width / 2 - (title!.x + title!.width / 2))).toBeLessThanOrEqual(2);
    await expect(term.locator("[data-part='title']")).toContainText("zsh");
    const body = term.locator("pre");
    const style = await body.evaluate((el) => ({ font: getComputedStyle(el).fontFamily, size: parseFloat(getComputedStyle(el).fontSize), line: parseFloat(getComputedStyle(el).lineHeight) }));
    expect(style.font).toMatch(/^"JetBrains Mono"/);
    expect(style.line / style.size).toBeLessThanOrEqual(1.5);
    const text = await body.innerText();
    expect(text).toMatch(/^Last login: /);
    expect(text).toMatch(/library \(main\) \$ corrective /);
    expect(text).toMatch(/library \(main\) \$ build /);
    expect(text.trimEnd()).toMatch(/library \(main\) \$$/);
    await expect(body.locator("[data-part='cursor']")).toBeVisible();
    expect((await term.boundingBox())!.width).toBeLessThanOrEqual(760);
  });

  test("the terminal and the plugins speak the same language", async ({ page }) => {
    await page.goto("/work/voy/");
    const skills = page.locator("[data-drawing='skills']");
    await expect(skills.locator("ul > li [data-part='box'][data-kind='agent']")).toHaveCount(6);
    expect(await skills.locator("pre").evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"JetBrains Mono"/);
    const flows = page.locator("[data-drawing='plugins'] ol");
    await expect(flows).toHaveCount(2);
    expect(await flows.nth(0).locator("[data-part='box']").evaluateAll((ms) => ms.map((m) => m.getAttribute("data-kind")))).toEqual(["agent", "agent", "agent"]);
    expect(await flows.nth(1).locator("[data-part='box']").evaluateAll((ms) => ms.map((m) => m.getAttribute("data-kind")))).toEqual(["person", "check"]);
  });

  test("every drawing on the site is drawn in boxes, in one look", async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 900 });
    const seen = new Set<string>();
    for (const path of ["/", "/work/voy/", "/work/booking-engine/", "/design-system/"]) {
      await page.goto(path);
      const looks = await page.locator("[data-part='box']").evaluateAll((els) =>
        els.map((el) => {
          const s = getComputedStyle(el);
          return `${el.getAttribute("data-tone")}|${s.borderTopLeftRadius}|${s.backgroundColor}`;
        }),
      );
      for (const l of looks) seen.add(l);
      expect(await page.locator("[data-part='marker']").count(), path).toBe(0);
    }
    const tones = [...seen].map((l) => l.split("|")[0]);
    expect(new Set(tones)).toEqual(new Set(["step", "person", "focus", "outcome"]));
    for (const tone of ["step", "person", "focus", "outcome"]) {
      expect(new Set([...seen].filter((l) => l.startsWith(`${tone}|`))).size, tone).toBe(1);
    }
  });

  test("the style guide documents the language with its real pieces", async ({ page }) => {
    await page.goto("/design-system/");
    const section = page.locator("section", { has: page.getByRole("heading", { name: "Diagrams", level: 2 }) });
    await expect(section).toBeVisible();
    for (const rule of ["Boxes say who acts", "Black marks the focus", "Tags name the tool", "Lanes say where", "Two kinds of line", "No shadows"]) {
      await expect(section.getByText(rule, { exact: false }).first()).toBeVisible();
    }
    const sample = section.locator("[data-drawing]");
    await expect(sample.locator("ol > li")).toHaveCount(5);
    for (const key of ["A step", "A person", "The memory", "What it makes", "Where it happens", "The flow", "Logged"]) {
      await expect(sample.getByRole("list", { name: "Key" }).getByText(key, { exact: true })).toBeVisible();
    }
    for (const value of ["--diagram-line", "--diagram-dash", "--diagram-box", "--diagram-lane", "--color-muted", "--font-mono"]) {
      await expect(section.getByText(value, { exact: true })).toBeVisible();
    }
    const ids = await page.locator("[id]").evaluateAll((els) => els.map((el) => el.id));
    expect(ids.length).toBe(new Set(ids).size);
  });

  test("each diagram has a key of the boxes and lines it uses", async ({ page }) => {
    await page.goto("/work/voy/");
    const key = page.locator("[data-drawing='pipeline']").getByRole("list", { name: "Key" });
    for (const text of ["A step", "A person", "The memory", "What it makes", "Where it happens", "The flow", "Logged to the memory"]) {
      await expect(key.getByText(text, { exact: true })).toBeVisible();
    }
    await page.goto("/work/booking-engine/");
    await expect(page.locator("[data-drawing='money']").getByRole("list", { name: "Key" }).getByText("Both ways", { exact: true })).toBeVisible();
  });

  // The owner: the key named marks the drawing never showed. Narrower than the board, a drawing is a list that writes
  // out what each box is, its tools and where its lines go, and draws no tool dots, arrows or dashed lines, so the key
  // goes with the board. Wherever a key shows, every mark it names is drawn beside it.
  test("a key shows only beside the board, and every mark it names is drawn there", async ({ page }) => {
    for (const path of ["/work/voy/", "/work/booking-engine/", "/design-system/"]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      const figures = page.locator("figure[data-drawing]:has(ul[aria-label='Key'])");
      const n = await figures.count();
      expect(n, path).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        await expect(figures.nth(i).getByRole("list", { name: "Key" })).toBeVisible();
        const { named, drawn } = await figures.nth(i).evaluate((f) => {
          const shown = (el: Element) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
          };
          const key = f.querySelector("ul[aria-label='Key']")!;
          const named = [...key.querySelectorAll(":scope > li")].map((li) => {
            const tone = li.querySelector("[data-tone]")?.getAttribute("data-tone");
            if (tone) return `box ${tone}`;
            if (li.querySelector("[class$='_tag']")) return "tools";
            const g = li.querySelector("svg g")!;
            return g.matches("[class$='_logged']") ? "logged" : g.querySelectorAll("path").length > 2 ? "both" : "flow";
          });
          const drawn = new Set<string>();
          for (const b of f.querySelectorAll("[data-part='box'][data-tone]")) if (shown(b)) drawn.add(`box ${b.getAttribute("data-tone")}`);
          // On the board a box's tools sit in its bar behind three dots, as the key draws them.
          for (const top of f.querySelectorAll("[data-part='box'] > [data-tags]")) {
            const dots = getComputedStyle(top, "::before");
            if (shown(top) && top.querySelector("[class$='_tags'] li") && dots.content !== "none" && parseFloat(dots.width) > 0) drawn.add("tools");
          }
          for (const g of f.querySelectorAll("svg g[data-from]")) {
            if (shown(g)) drawn.add(g.matches("[class$='_logged']") ? "logged" : g.hasAttribute("data-both") ? "both" : "flow");
          }
          return { named, drawn: [...drawn] };
        });
        expect(named.length, `${path} key ${i}`).toBeGreaterThan(0);
        for (const mark of named) expect(drawn, `${path} key ${i} names ${mark}`).toContain(mark);
      }
      for (const width of [900, 375]) {
        await page.setViewportSize({ width, height: 900 });
        for (let i = 0; i < n; i++) await expect(figures.nth(i).getByRole("list", { name: "Key" }), `${path} at ${width}px`).toBeHidden();
      }
    }
  });
});

test.describe("a page loads when a visitor shows they may open it, not when its link comes into view", () => {
  // Next.js loads the page behind every link in view; here a page loads only when a pointer is over its link, the
  // keyboard is on it or a finger touches it. So a visit asks for no more than it shows: no other page's data, and no
  // image another page draws (the CV's avatar was fetched by the home page, and the browser warned it went unused).
  const pageData = (r: import("@playwright/test").Request) => {
    const p = new URL(r.url()).pathname;
    return r.resourceType() === "fetch" && !p.startsWith("/api/") && (p.endsWith("/") || p.includes("/__next."));
  };
  const pageOf = (r: import("@playwright/test").Request) => new URL(r.url()).pathname.replace(/__next\..*$/, "");
  const nav = (page: import("@playwright/test").Page, name: string) =>
    page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true });

  for (const path of ["/", "/work/", "/cv/", "/work/voy/", "/design-system/", "/word-ascii/"]) {
    test(`${path}, read to its end, loads no other page, and fetches or preloads only images it draws`, async ({ page }) => {
      const loaded: string[] = [];
      const images: string[] = [];
      page.on("request", (r) => {
        if (pageData(r)) loaded.push(pageOf(r));
        if (r.resourceType() === "image") images.push(new URL(r.url()).pathname);
      });
      await page.goto(path, { waitUntil: "load" });
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(1500);
      expect(loaded, "other pages' data loaded without a visitor's sign").toEqual([]);
      const drawn = await page.evaluate(() => {
        const urls = new Set<string>();
        for (const img of document.images) if (img.currentSrc) urls.add(new URL(img.currentSrc).pathname);
        for (const el of document.querySelectorAll("*"))
          for (const m of getComputedStyle(el).backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)) urls.add(new URL(m[1], location.href).pathname);
        return [...urls];
      });
      // A preload names its image (href) or the image's sizes (imagesrcset), of which the browser draws one.
      const preloads = await page.locator('link[rel="preload"][as="image"]').evaluateAll((ls) =>
        ls.map((l) =>
          [l.getAttribute("href"), ...(l.getAttribute("imagesrcset") ?? "").split(",").map((c) => c.trim().split(/\s+/)[0])]
            .filter((u): u is string => !!u)
            .map((u) => new URL(u, location.href).pathname),
        ),
      );
      expect(images.filter((i) => !drawn.includes(i)), "images fetched that the page doesn't draw").toEqual([]);
      expect(preloads.filter((us) => !us.some((u) => drawn.includes(u))), "images preloaded that the page doesn't draw").toEqual([]);
    });
  }

  test("a pointer over a link loads its page, and the visit opens it without loading it again", async ({ page }) => {
    const loaded: string[] = [];
    page.on("request", (r) => pageData(r) && loaded.push(pageOf(r)));
    await page.goto("/", { waitUntil: "load" });
    await page.waitForTimeout(1000);
    await nav(page, "CV").hover();
    await expect.poll(() => loaded.includes("/cv/"), { timeout: 5000 }).toBe(true);
    expect([...new Set(loaded)]).toEqual(["/cv/"]);
    await page.waitForTimeout(500);
    const before = loaded.length;
    await nav(page, "CV").click();
    await expect(page).toHaveURL(/\/cv\/$/);
    await expect(page.locator("main h1")).toHaveText(cv.name);
    expect(loaded.length, "the CV loaded again on the visit").toBe(before);
  });

  test("the keyboard on a link loads its page", async ({ page }) => {
    const loaded: string[] = [];
    page.on("request", (r) => pageData(r) && loaded.push(pageOf(r)));
    await page.goto("/", { waitUntil: "load" });
    await page.waitForTimeout(1000);
    await nav(page, "Work").focus();
    await expect.poll(() => loaded.includes("/work/"), { timeout: 5000 }).toBe(true);
    expect([...new Set(loaded)]).toEqual(["/work/"]);
  });

  test.describe("on a touch screen", () => {
    test.use({ hasTouch: true });
    test("a finger on a link loads its page", async ({ page }) => {
      const loaded: string[] = [];
      page.on("request", (r) => pageData(r) && loaded.push(pageOf(r)));
      await page.goto("/", { waitUntil: "load" });
      await page.waitForTimeout(1000);
      await nav(page, "System").dispatchEvent("touchstart");
      await expect.poll(() => loaded.includes("/design-system/"), { timeout: 5000 }).toBe(true);
      expect([...new Set(loaded)]).toEqual(["/design-system/"]);
    });
  });
});
