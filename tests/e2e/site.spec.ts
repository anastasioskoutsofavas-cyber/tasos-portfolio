import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const pages = ["/", "/work/voy/", "/work/booking-engine/", "/work/samothraki/", "/work/eucalyptus/", "/work/trainline/", "/work/zebra/", "/work/alexandroupolis/", "/design-system/", "/cv/"];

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

    test(`${path} has one h1, a title and loads Inter`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page).toHaveTitle(/Koutsofavas/);
      const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
      expect(family).toMatch(/Inter/);
      expect(await page.evaluate(() => document.fonts.check("16px Inter") || [...document.fonts].some((f) => /Inter/.test(f.family) && f.status === "loaded"))).toBe(true);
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

  test("leads the case studies with AI Code Components, then the booking engine", async ({ page }) => {
    await page.goto("/");
    const cards = page.getByRole("region", { name: "Selected work" }).getByRole("listitem");
    await expect(cards).toHaveCount(7);
    await expect(cards.nth(0)).toContainText("Voy");
    await expect(cards.nth(1)).toContainText("Booking engine");
    await expect(cards.nth(2)).toContainText("samothraki.com");
    await cards.nth(0).getByRole("link").click();
    await expect(page).toHaveURL(/\/work\/voy\/$/);
  });

  test("lists all 35 projects, links archived ones to outboxed.net, and none that is offline", async ({ page }) => {
    await page.goto("/");
    const items = page.getByRole("region", { name: "All projects" }).getByRole("listitem");
    await expect(items).toHaveCount(35);
    const trainline = items.filter({ hasText: "Design System for Trainline" });
    await expect(trainline.getByRole("link")).toHaveAttribute("href", "https://outboxed.net/work/trainline-design-system/");
    await expect(trainline).not.toContainText("Offline");
    const fundmap = items.filter({ hasText: "Fundmap" });
    await expect(fundmap.getByRole("link")).toHaveCount(0);
    await expect(fundmap).toContainText("Offline");
    const zebra = items.filter({ hasText: "Design System for Zebra Technologies" });
    await expect(zebra.getByRole("link")).toHaveAttribute("href", "https://zeta-ds.webflow.io/");
  });

  test("shows a project's screenshot on hover and on keyboard focus, with no animation", async ({ page }) => {
    await page.goto("/");
    const items = page.getByRole("region", { name: "All projects" }).getByRole("listitem");
    const deriv = items.filter({ hasText: "Deriv" });
    const preview = deriv.locator("figure");
    await expect(preview).toBeHidden();
    await deriv.hover();
    await expect(preview).toBeVisible();
    expect(await preview.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
    await page.mouse.move(0, 0);
    const xbto = items.filter({ hasText: "XBTO" });
    await xbto.getByRole("link").focus();
    await expect(xbto.locator("figure")).toBeVisible();
  });
});

test.describe("case studies", () => {
  test("Voy is words and diagrams only", async ({ page }) => {
    await page.goto("/work/voy/");
    await expect(page.locator("h1")).toHaveText("AI Code Components");
    await expect(page.getByText("AI-first Design Engineer", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Apr 2026 – Dec 2026")).toBeVisible();
    await expect(page.locator("main img")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "From Figma to tested code" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "The proof" })).toBeVisible();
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

test.describe("design system", () => {
  test("documents the colour tokens with their values and contrast", async ({ page }) => {
    await page.goto("/design-system/");
    await expect(page.getByText("#2529d8")).toBeVisible();
    await expect(page.getByText(/paper on blue/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Motion" })).toBeVisible();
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
});

test("an unknown address shows the site's own 404 page", async ({ page }) => {
  const res = await page.goto("/no-such-page/");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toContainText("isn’t here");
});
