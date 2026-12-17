# Terminal Look Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every page in JetBrains Mono, prompt lines before section headings, a block cursor after
each headline, and a complete dark mode in the brand ink that follows the device.

**Architecture:**
- Tokens gain colour roles (surface, text, accent…) with a light and a dark value. `tokensToCss`
  writes the light set on `:root` and the dark set in a `prefers-color-scheme: dark` query.
- Pages, components and drawings switch from brand names to roles by meaning. Brand colours stay
  only where the brand itself is meant (the blue panel, the solid pill, mint, lime).
- The portrait gets a second, inverted grid made by the identity's own formula, plus dark stills.
  It rebuilds when the scheme changes while the page is open.

**Tech Stack:** Next.js 16 static export, React 19, TypeScript, CSS Modules, Vitest, Playwright with
axe. Python 3.12 venv at `~/.venvs/word-ascii-identity` for the grid script.

**Spec:** `docs/superpowers/specs/2026-12-17-terminal-look-design.md`

## Global Constraints

- **Branch.** Work on `terminal-look`. Never merge, push or deploy: the owner asks for those.
- **Commits.**
  - The body says why.
  - The last two lines are `Made-With: Claude Code` and
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Stage by path. Never stage `.gitignore` (not ours) or `.diagram-design`.
- **Next docs first.** Before using a Next API, read its guide in `node_modules/next/dist/docs/`.
  This version differs from what you may know.
- **Font.**
  - The only font is JetBrains Mono 400, 700 and 800.
  - The files are self-hosted woff2 Latin subsets with `font-display: swap`.
  - The 700 is preloaded on every page.
  - The stack is `"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace`.
- **Dark values (owner-approved).**
  - Surface `#181428`, text `#f4f3f1`, accent `#8e90ff`.
  - The blue panel (`#2529d8` with paper text) and the solid Contact pill are the same in both
    schemes.
- **Contrast.** Every text pair is at least 4.5:1, in both schemes.
- **Colour literals.** None in any `src/**/*.css` or `src/**/*.tsx` file. Colours live in
  `src/tokens/tokens.ts` only.
- **Accessible names.** Every heading's, region's and link's accessible name stays as it is. The
  prompt and the cursor are hidden from assistive tech.
- **Motion.** Reduced motion stops every animation (the existing rule in `globals.css`). The blink
  duration lives in `tokens.motion`.
- **Wording.** Change no words. This includes the diagrams: re-lay them out, never shorten them.
- **Gates.** `npm run build` (which runs the contact-details check), `npx vitest run`,
  `npx playwright test`, `npm run lint` and `npx tsc --noEmit` all pass at the end of every task.

## Review Focus

1. **A character the font subset lacks.** Today that is `→` and `✓` on the Voy page. Such a
   character falls back to another font mid-line. Pinned by Task 2's subset-coverage test.
2. **The device switches theme while the page is open.** The page flips through CSS, but the
   portrait has drawn its atlas and grid already. It must redraw in the new scheme. Pinned by
   Task 6's scheme-switch test.
3. **Focus rings in dark.** An ink ring on the ink surface vanishes. Pinned by Task 4's dark
   focus-ring test.
4. **Hover states in dark.** axe never hovers, so the outline pill's hover (accent fill) and link
   hovers go unchecked. Pinned by Task 4's hover-contrast test.
5. **Dark mode without JavaScript.** The still image is all there is. It must be the dark still,
   not a light square on an ink page. Pinned by Task 7's no-JS dark test.
6. **Pictures with a light background baked in.**
   - The CV avatar is ink letters on a paper square.
   - The footer photo is blended with `multiply`, which vanishes on ink.
   - Both need a dark treatment. Pinned by Task 7's avatar and footer tests.

---

### Task 1: Diagrams laid out for mono, before the font changes

**Files:**
- Modify: `src/lib/diagram.ts`, `src/content/diagrams.ts`, and
  `src/components/drawings/diagram.module.css` only if Step 4's fallback is needed
- Test: `tests/unit/diagram.test.ts`

**Interfaces:**
- Produces: `export function minBoxWidth(s: Step): number` in `src/lib/diagram.ts`.

- [ ] **Step 1: Write the failing test**

  Add "every box is at least as wide as its words in JetBrains Mono" to `diagram.test.ts`. For
  every spec exported from `src/content/diagrams.ts`, and every step, assert
  `s.w >= minBoxWidth(s)`.

  Unit-test `minBoxWidth` itself:
  - `minBoxWidth({ name: "Checks", … })` with no sub is `Math.ceil(6 * 0.6 * 14) + 24`, which is
    `51 + 24 = 75`.
  - A step whose sub is longer than its name is sized by the sub at 13px.

- [ ] **Step 2: Run it and see it fail**

  Run: `npx vitest run tests/unit/diagram.test.ts`

  Expected: FAIL. 22 of 35 boxes are too narrow, for example "Write a corrective", 152 < 176.

- [ ] **Step 3: Implement `minBoxWidth`**

  - The width is `ceil(max(name.length × 0.6 × NAME_PX, each sub line's length × 0.6 × SUB_PX)) + 2 × 12`.
  - Set `NAME_PX = 14` and `SUB_PX = 13`. The 0.6 is JetBrains Mono's fixed advance.
  - Then re-lay out `diagrams.ts`. Widen each `w` to at least `minBoxWidth`, and move `x` values
    so `validate(spec)` stays empty and every existing diagram test passes.
  - Update the header comment: widths are measured in JetBrains Mono.

- [ ] **Step 4: Fallback, only if a board cannot fit**

  If a board cannot fit `tokens.diagram.width` (the pipeline is at 944 of 960 today):
  - Set `NAME_PX = 13` and `SUB_PX = 12`.
  - Change the diagram name and sub font sizes in `diagram.module.css` to 13px and 12px to match.
  - Say so in the commit body.

- [ ] **Step 5: Run every gate**

  Expected: all pass. The boxes are now wider than their Inter words, which the fit tests allow.

- [ ] **Step 6: Commit**

### Task 2: JetBrains Mono on every page

**Files:**
- Create: `scripts/subset-fonts.sh`
- Modify: `public/fonts/jetbrains-mono-latin-{400,700,800}.woff2` (rebuilt),
  `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/tokens/tokens.ts`,
  `src/lib/ascii-portrait.ts`, `src/content/projects.ts`, `src/content/work-list.ts`,
  `src/components/WorkList.tsx`, `src/components/WorkList.module.css`,
  `src/app/design-system/page.module.css`, and every CSS file that uses
  `--weight-light|medium|semibold`
- Test: `tests/unit/tokens.test.ts`, `tests/unit/portrait.test.ts`, `tests/e2e/site.spec.ts`

**Interfaces:**
- Consumes: Task 1's mono box widths.
- Produces:
  - `tokens.font.mono` holds the stack above.
  - `tokens.weight` is `{ regular: 400, bold: 700, heavy: 800 }`.
  - The CSS properties are `--font-mono`, `--weight-regular`, `--weight-bold` and
    `--weight-heavy`.
  - `FONT` in `ascii-portrait.ts` is `tokens.font.mono`.

- [ ] **Step 1: Write the failing tests**

  Unit, in `tokens.test.ts`:
  - Replace the "mono font for technical labels only" test with
    "has one font, JetBrains Mono, in three weights".
  - Assert `tokens.font.mono` equals the stack above.
  - Assert `tokens.weight` equals `{ regular: 400, bold: 700, heavy: 800 }`.
  - Keep the diagram geometry assertion.
  - In the CSS test, assert `--weight-regular:400;` and `--weight-heavy:800;`, and assert the CSS
    does not contain `--weight-medium`.
  - Change the display-scale test's first step to `[0, 28, 36]`. In mono at 32px,
    "alexandroupolis.com" is 365px, wider than a 375px phone's 327px inside the gutters. At 28px
    it is 319px.

  E2E, in the `every page` loop:
  - Replace `loads Inter` with `${path} has one h1, a title and is set in JetBrains Mono`.
    - Assert body `fontFamily` matches `/^"JetBrains Mono"/`.
    - Assert `document.fonts.check('400 16px "JetBrains Mono"')` is true.
    - Assert no response URL matches `/_next\/static\/media\/.*\.woff2/`. That was Inter.
  - Add `${path}'s text is all in the JetBrains Mono subset`.
    - In the page, collect the `unicodeRange` of every `CSSFontFaceRule` whose family is JetBrains
      Mono.
    - Parse it into ranges.
    - Assert every code point of `document.body.innerText` falls in one. Ignore `\n`.
  - Change "draws in self-hosted JetBrains Mono, preloading only the 700" into a loop over
    `pages`, as `${path} preloads only the 700 of JetBrains Mono`.
    - Assert the font preloads equal `["/fonts/jetbrains-mono-latin-700.woff2"]`, with no other
      font preload of any kind.
    - Keep the home-only checks: three weights loaded, three files fetched.
  - Add "Euroglass is set like every other project". Its name's `fontFamily` equals the first
    item's.

- [ ] **Step 2: Run them and see them fail**

  Run: `npx vitest run tests/unit/tokens.test.ts && npm run build && npx playwright test -g "JetBrains|Euroglass"`

  Expected:
  - The tokens tests fail on the weights and the stack.
  - The e2e fails: body is Inter, `→` and `✓` are outside the subset, and the CV has no preload.

- [ ] **Step 3: Rebuild the subsets with `scripts/subset-fonts.sh`**

  - The script reads the skill's `JetBrainsMono-{Regular,Bold,ExtraBold}.ttf` from
    `.claude/skills/word-ascii-identity/engine/fonts/`.
  - It runs `uvx --from 'fonttools[woff]' pyftsubset` with `--layout-features='*' --flavor=woff2`,
    into `public/fonts/jetbrains-mono-latin-{400,700,800}.woff2`.
  - Unicodes: the current range plus `U+2190-2193` and `U+2713`.
  - The script fails unless every output file's character map holds `0x2192` and `0x2713`. Check
    with fontTools through `uvx`, because pyftsubset silently drops code points a font lacks.
  - Put the same range in all three `unicode-range` descriptors in `globals.css`.
  - Rewrite the `@font-face` comment: the site's one font, 700 preloaded on every page.

- [ ] **Step 4: Make JetBrains Mono the site font**

  - **Tokens.** Set the new `tokens.font.mono` and `tokens.weight`. Rewrite the font JSDoc: the
    site's one font.
  - **`ascii-portrait.ts`.** `FONT = tokens.font.mono`.
  - **`layout.tsx`.**
    - Remove `next/font/google` and the `inter` class.
    - Call `preload("/fonts/jetbrains-mono-latin-700.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" })`
      in `RootLayout`.
    - Remove the preload from `page.tsx`.
  - **`globals.css`.**
    - Body is `font-family: var(--font-mono)` and `font-weight: var(--weight-regular)`.
    - `.display` drops its `letter-spacing`, uses `var(--weight-heavy)`, and gets
      `overflow-wrap: break-word`. That way a word too long for a 320px phone breaks instead of
      scrolling sideways.
  - **Display scale.** The first display step becomes 28/36. Tell the owner.
  - **Weight uses across all CSS.**
    - `--weight-light` and `--weight-medium` become `--weight-regular`.
    - `--weight-semibold` becomes `--weight-bold`.
  - **The design-system page.** Its literal `font-family: ui-monospace…` becomes
    `var(--font-mono)`.
  - **Euroglass.** Delete the `font?: "trebuchet"` field and value from `projects.ts`, from
    `WorkItem` and `workList()`, the `.trebuchet` rule and its class in `WorkList.tsx`.

- [ ] **Step 5: Run every gate**

  Run: `npm run build && npx vitest run && npx playwright test && npm run lint && npx tsc --noEmit`

  Expected: all pass. The diagram fit tests pass because Task 1 sized the boxes for mono.

- [ ] **Step 6: Commit**

### Task 3: Colour roles with a dark set

**Files:**
- Modify: `src/tokens/tokens.ts`, `src/tokens/contrast.ts`
- Test: `tests/unit/tokens.test.ts`, `tests/unit/contrast.test.ts`

**Interfaces:**
- Produces:
  - `tokens.scheme.light` and `tokens.scheme.dark`, each `Record<Role, string>`.
  - `type Role = "surface" | "raised" | "text" | "text-soft" | "text-muted" | "accent" | "rule" | "tint" | "tint-accent" | "focus"`.
  - The CSS properties are `--color-<role>`. In dark, `--focus-color` is overridden.
  - `textPairs` entries gain `scheme: "light" | "dark"`.

  | role | light | dark |
  |---|---|---|
  | surface | `#f4f3f1` | `#181428` |
  | raised | `#ffffff` | `#231e38` |
  | text | `#181428` | `#f4f3f1` |
  | text-soft | `rgb(24 20 40 / 0.6)` | `rgb(244 243 241 / 0.7)` |
  | text-muted | `#4f4b5c` | `#a9a6b3` |
  | accent | `#2529d8` | `#8e90ff` |
  | rule | `rgb(24 20 40 / 0.25)` | `rgb(244 243 241 / 0.25)` |
  | tint | `rgb(24 20 40 / 0.05)` | `rgb(244 243 241 / 0.06)` |
  | tint-accent | `rgb(37 41 216 / 0.05)` | `rgb(142 144 255 / 0.12)` |
  | focus | `#181428` | `#f4f3f1` |

- [ ] **Step 1: Write the failing tests**

  `tokens.test.ts`:
  - "has a light and a dark value for every colour role" equals the table.
  - The existing brand-colour tests still pass unchanged.

  `tokensToCss` test, "writes the light roles on :root and the dark ones for a dark device":
  - The CSS contains `--color-surface:#f4f3f1;` before any `@media`.
  - The CSS contains `color-scheme:light dark;`.
  - It contains `@media (prefers-color-scheme:dark){:root{`.
  - That block contains `--color-surface:#181428;`, `--color-accent:#8e90ff;` and
    `--focus-color:#f4f3f1;`.

  `contrast.test.ts`, "checks every role pair in both schemes":
  - `textPairs` names include, for each scheme:
    - text on surface, text on raised
    - soft text on surface
    - muted text on surface, raised, tint and tint-accent
    - accent on surface, raised and tint-accent
    - surface on accent (the outline pill's hover)
    - paper on blue, ink on mint
  - The existing ≥4.5 test then covers them.

- [ ] **Step 2: Run them and see them fail**

  Run: `npx vitest run tests/unit/tokens.test.ts tests/unit/contrast.test.ts`

  Expected: FAIL, because `tokens.scheme` is undefined.

  **Pair names.**
  - Role pairs are named `"<Fg> on <bg> (<scheme>)"`, for example `"Accent on surface (dark)"`
    and `"Muted text on tint (light)"`.
  - The nine existing light pair names stay as they are as well.

- [ ] **Step 3: Implement `tokens.scheme`**

  - Add `tokens.scheme` with the table's values, and the roles' CSS in `tokensToCss`.
  - The dark query is a `@media (prefers-color-scheme:dark){:root{…}}` block after the width
    queries.
  - In `contrast.ts`, build the pairs. Flatten alpha roles onto their background with `over()`:
    for example, dark tint is `over("#f4f3f1", 0.06, "#181428")`.
  - Keep the existing light pair names, so the drawings test's names still match.
  - Expected ratios for reference: dark accent on surface 6.48, on raised 5.77; muted on tint
    6.53.

- [ ] **Step 4: Run every gate.** Expected: all pass, with no visible change yet.

- [ ] **Step 5: Commit**

### Task 4: Pages and components use the roles

**Files:**
- Modify: `src/app/globals.css`, `src/app/page.module.css`, `src/app/cv/page.module.css`,
  `src/app/work/[slug]/page.module.css`, `src/app/design-system/page.module.css`,
  `src/app/not-found.tsx`, `src/components/{Nav,Footer,PillLink,WorkList}.module.css`
- Test: `tests/e2e/site.spec.ts`

**Interfaces:**
- Consumes: the `--color-<role>` properties from Task 3.

**Mapping, by what a use means** (applies to Tasks 4 and 5):

| use | becomes |
|---|---|
| page, nav bar or footer background (`paper`) | `--color-surface` |
| a white fill behind text (outline pill, cards) | `--color-raised` |
| body text (`ink`) | `--color-text` |
| `ink-60` text | `--color-text-soft` |
| `muted` text | `--color-text-muted` |
| blue as text, link, underline, border or outline, on the page surface or a raised fill | `--color-accent` |
| blue text on a fixed paper or white fill (the Offline chip on the panel, the solid pill's hover) | unchanged: brand blue |
| `ink-25` | `--color-rule` |
| `ink-5` | `--color-tint` |
| `blue-5` | `--color-tint-accent` |
| blue as a fill (panel, solid pill, skip link); paper, white or white-80 as text on blue; mint; lime | unchanged |

- [ ] **Step 1: Write the failing tests**

  In the `every page` loop, add `${path} has no serious accessibility problems in dark mode`:
  - `page.emulateMedia({ colorScheme: "dark" })`, then the same axe check as the light one.
  - Add `.exclude("figure")`. Task 5 removes it.

  Add a `dark mode` describe. Each test starts with `emulateMedia({ colorScheme: "dark" })`.
  - "the page, the nav bar and the footer are ink, with paper text":
    - `body` background is `rgb(24, 20, 40)` and its colour is `rgb(244, 243, 241)`.
    - The nav `header` background is `rgb(24, 20, 40)`.
  - "links in the headline are the lighter blue; the blue panel and the Contact pill stay brand
    blue":
    - The home `h1 a` colour is `rgb(142, 144, 255)`.
    - `#work` background is `rgb(37, 41, 216)`.
    - The nav's Contact pill background is `rgb(37, 41, 216)`.
  - "every keyboard focus ring stands out in dark mode": reuse the light focus-ring test's helper
    for `/` and `/cv/` under dark.
  - "pills keep their contrast when hovered, in dark mode":
    - Hover the footer's CV pill (outline) and the nav's Contact pill (solid).
    - Each pill's computed `color` against its `background-color` is at least 4.5:1. Compute the
      ratio in the page with the WCAG formula.
  - "the light scheme looks exactly as before": light `body` background is
    `rgb(244, 243, 241)` and the `h1 a` colour is `rgb(37, 41, 216)`.

- [ ] **Step 2: Run them and see them fail**

  Run: `npm run build && npx playwright test -g "dark"`

  Expected: FAIL, because the body is still paper in dark.

- [ ] **Step 3: Apply the mapping** to every file listed. The pill focus outline `--color-blue`
  becomes `--color-accent`.

- [ ] **Step 4: Run every gate.** Expected: all pass, and the light screenshots look unchanged.

- [ ] **Step 5: Commit**

### Task 5: Drawings and diagrams in dark

**Files:**
- Modify: `src/components/drawings/diagram.module.css`,
  `src/components/drawings/drawings.module.css`
- Test: `tests/e2e/site.spec.ts`, `tests/unit/drawings.test.ts` (it must keep passing)

- [ ] **Step 1: Write the failing tests**

  - Remove `.exclude("figure")` from the dark axe test.
  - Add "in dark mode, every diagram box is a raised box with a visible edge" on `/work/voy/` and
    `/work/booking-engine/`. For each box:
    - Its `background-color` is not `rgba(0, 0, 0, 0)`.
    - Its `background-color` is not the white `rgb(255, 255, 255)`.
    - Its border colour against `rgb(24, 20, 40)` is at least 2:1.
  - Add "the drawn terminal keeps its own window colours in dark mode". Its close, minimise and
    zoom lights still compute to the `tokens.window` values.

- [ ] **Step 2: Run them and see them fail**

  Run: `npm run build && npx playwright test -g "dark"`

  Expected: the axe check fails on the drawing pages.

- [ ] **Step 3: Apply Task 4's mapping to both drawing stylesheets**

  - White box fills become `raised`.
  - Lines and second lines become `text-muted`.
  - Paper as a box fill becomes `surface`, and paper as text on blue stays paper.
  - Keep at least one `var(--color-blue)` in each sheet, as the drawings test requires. The focal
    box's blue fill stays brand.

- [ ] **Step 4: Run every gate.** Expected: all pass.

- [ ] **Step 5: Commit**

### Task 6: The portrait in dark

**Files:**
- Create: `scripts/make-portrait-grid.py`
- Modify: `src/content/portrait.ts`, `src/lib/ascii-portrait.ts`,
  `src/components/hero/AsciiPortrait.tsx`, `src/components/hero/hero.module.css`
- Test: `tests/unit/portrait.test.ts`, `tests/e2e/site.spec.ts`

**Interfaces:**
- Produces:
  - `export const portraitGridDark: string` in `portrait.ts`, the same format as
    `portraitGrid`.
  - The engine reads a seventh canvas variable, `--on-mint`.

- [ ] **Step 1: Write `scripts/make-portrait-grid.py`**

  Port the hero brief's `make_grid.py`, with an `--invert` flag:

  ```
  usage: make-portrait-grid.py CUTOUT.png [--invert]   (run with ~/.venvs/word-ascii-identity/bin/python)
  D = g if invert else 1 - g    # the identity's tone_map: light letters on a dark surface
  ```

  - Everything else is as `make_grid.py`: erode 5, CLAHE 3.0 on 8×8, bilateral 15/60/15,
    1st–99th percentile stretch inside the mask, a 72 × 116 area resize, then
    `v = clip((D − 0.12) / 0.7) ^ 1.5`, `.` where the alpha is below 0.45, and base 36.
  - The cutout photo is not committed. The comment names its input as "the background-removed
    portrait from the hero brief", with no path.

- [ ] **Step 2: Prove the port**

  The input is the hero brief's `portrait-cutout-1024.png`, which the owner keeps locally and is
  never committed. Run:
  ```
  ~/.venvs/word-ascii-identity/bin/python scripts/make-portrait-grid.py <cutout> > <scratch>/light.txt
  ```
  Then diff it against `portraitGrid`.

  First run the brief's own `make_grid.py`, unchanged, in the same venv. If its output already
  differs from `portraitGrid`, the difference comes from the OpenCV build, not the port.
  - Then the port must match the brief's script's output exactly.
  - It must also match `portraitGrid` to within one base-36 step on at least 98% of the cells.

  Otherwise expected: identical. If neither holds, fix the port before going on.

- [ ] **Step 3: Write the failing unit tests**

  In `portrait.test.ts`:
  - "the dark grid has the light grid's shape and the same empty cells": same rows and columns,
    and the `.` positions are equal.
  - "the dark grid's strengths run the other way": the Pearson correlation of the two grids'
    strengths over the shared non-empty cells is below −0.5.

- [ ] **Step 4: Run them and see them fail**

  Run: `npx vitest run tests/unit/portrait.test.ts`

  Expected: FAIL, because `portraitGridDark` is undefined.

- [ ] **Step 5: Generate the dark grid**

  Run the script with `--invert` and paste the output into `portrait.ts` as `portraitGridDark`,
  with a comment saying how it was made.

- [ ] **Step 6: Write the failing e2e tests**

  Each test uses `emulateMedia({ colorScheme: "dark" })`, and reduced motion where it says so.
  - "in dark mode the portrait draws light letters on the ink surface":
    - Reduced motion. Wait for `data-drawn` and the fonts.
    - The canvas's top-left pixel is (24, 20, 40).
    - At least 2% of the canvas's pixels have a luminance above 0.5.
  - "switching the device to dark while the page is open redraws the portrait in dark":
    - Load in light and wait for drawn.
    - `emulateMedia({ colorScheme: "dark" })`.
    - Poll until the top-left pixel is (24, 20, 40).
  - "Reveal in dark: the word under the pointer is dark letters on mint": as the light Reveal
    test, then inside the mint block's pixels some have a luminance below 0.1.

- [ ] **Step 7: Run them and see them fail**

  Run: `npm run build && npx playwright test -g "portrait|Reveal"`

  Expected: the dark tests fail, because the surface is paper.

- [ ] **Step 8: Make the portrait follow the scheme**

  - **`hero.module.css`.** The canvas variables become roles:
    - `--ink: var(--color-text)`
    - `--ink-3: var(--color-text-muted)`
    - `--blue: var(--color-accent)`
    - `--green: var(--color-lime)`
    - `--mint: var(--color-mint)`
    - `--paper: var(--color-surface)`
    - `--on-mint: var(--color-ink)`, which is always the brand ink.
  - **Engine.**
    - `buildAtlas` adds `--on-mint` as colour set 6.
    - The hot word draws in set 6 in place of set 0.
    - Update the header comment's variable list.
  - **`AsciiPortrait.tsx`.**
    - Read the scheme with `useSyncExternalStore`: subscribe to
      `matchMedia("(prefers-color-scheme: dark)")`, with a server snapshot of `"light"`.
    - Make it a dependency of the effect, so a change destroys the portrait and creates it again
      with `portraitGridDark` or `portraitGrid`.
    - A recreated portrait replays its intro, and that is accepted.

- [ ] **Step 9: Run every gate.** Expected: all pass. Light-mode portrait tests unchanged.

- [ ] **Step 10: Commit** (script, grid, engine, component, CSS and tests)

### Task 7: Dark stills, the CV avatar and the footer photo

**Files:**
- Create: `scripts/render-portrait-stills.mjs`, `scripts/identity-dark.json`,
  `public/hero/portrait-dark-{600,800,1200}.webp`, `public/avatar-dark-{320,640}.webp`
- Modify: `src/components/hero/AsciiPortrait.tsx`, `src/components/hero/hero.module.css`,
  `src/app/cv/page.tsx`, `src/app/cv/page.module.css`, `src/components/Footer.module.css`
- Test: `tests/e2e/site.spec.ts`

- [ ] **Step 1: Write the failing tests**

  - "in dark mode without JavaScript, the still is the dark one, at full strength". Use
    `browser.newContext({ javaScriptEnabled: false, colorScheme: "dark" })`. The hero still's
    `currentSrc` matches `/portrait-dark-(600|800|1200)\.webp$/`, and its computed opacity is
    `"1"`.
  - The light no-JS test still passes, with `currentSrc` not matching `-dark`.
  - "in dark mode the CV avatar is the dark one": on `/cv/` under dark, the avatar's
    `currentSrc` matches `/avatar-dark-(320|640)\.webp$/`.
  - "in dark mode the footer photo is a negative that drops its sky into the ink": the footer
    photo element's computed `mix-blend-mode` is `screen` and its `filter` contains
    `invert(1)`.

- [ ] **Step 2: Run them and see them fail.** Expected: FAIL, because `currentSrc` is the light
  still.

- [ ] **Step 3: Write `scripts/render-portrait-stills.mjs`**

  - It starts `scripts/serve-out.mjs` on port 4322 and launches Playwright's chromium with dark
    and reduced motion.
  - It opens `/` and sets the hero figure's style `--size` to 600px.
  - For each output it uses one device scale factor:
    - 600: 1
    - 800: the figure at 400px and 2
    - 1200: 600px and 2
  - It waits for `data-drawn`, the three font weights and two animation frames.
  - It copies the canvas's top S × S pixels into an S × S canvas and saves
    `toDataURL("image/webp", 0.9)` to `public/hero/portrait-dark-S.webp`.
  - It stops the server.
  - The still is the portrait at rest, its 40% strength included, so in dark it shows at
    opacity 1.

- [ ] **Step 4: Use the stills**

  - Run `npm run build && node scripts/render-portrait-stills.mjs`.
  - Wrap the still in `<picture>` with
    `<source media="(prefers-color-scheme: dark)" srcSet="…dark 600w, 800w, 1200w" sizes={same}>`.
  - Give the picture `display: contents`.
  - In `hero.module.css`, add `@media (prefers-color-scheme: dark) { .still { opacity: 1 } }`.

- [ ] **Step 5: Make the CV avatar's dark version**

  - `scripts/identity-dark.json` is a copy of the skill's `identity.json` with a dark palette.
    The skill's files are not edited.
    - paper `#181428`, ink `#f4f3f1`, ink3 `#a9a6b3`
    - blue `#8e90ff`, green `#34bf49`, mint `#1cf1a5`
    - Its stream is the light avatar's words: the name and Outboxed.
  - Render it with
    `~/.venvs/word-ascii-identity/bin/python .claude/skills/word-ascii-identity/engine/wordascii.py <cutout> <out> --mask alpha --invert --identity scripts/identity-dark.json`.
  - Crop it square to the light avatar's framing and save it as 320 and 640 webp.
  - Use it in `/cv/` through `<picture>` with a dark `<source>`.
  - Put the light and dark avatars side by side in the scratchpad and check them before
    committing.

- [ ] **Step 6: Give the footer photo a dark treatment**

  In `Footer.module.css`, add
  `@media (prefers-color-scheme: dark) { .photo { filter: invert(1) contrast(200%); mix-blend-mode: screen; } }`.
  Use the real class name. This is a builder call: show it to the owner in the screenshots.

- [ ] **Step 7: Rebuild and run every gate**

  Expected: all pass, including "every picture declares its size".

- [ ] **Step 8: Commit** (scripts, webps, components, CSS, tests)

### Task 8: Prompt lines before section headings

**Files:**
- Create: `src/lib/prompt.ts`, `tests/unit/prompt.test.ts`
- Modify: `src/app/globals.css`, `src/app/work/[slug]/page.tsx`, `src/app/cv/page.tsx`,
  `src/app/design-system/page.tsx`
- Test: `tests/e2e/site.spec.ts`

**Interfaces:**
- Produces:
  - `export function promptFor(path: string): string`
  - `export function promptStyle(path: string): React.CSSProperties`, which returns
    `{ "--prompt": JSON.stringify(promptFor(path)) }`.

- [ ] **Step 1: Write the failing unit tests**

  | path | `promptFor` returns |
  |---|---|
  | `/` | `"~ %"` |
  | `/work/voy/` | `"~/work/voy %"` |
  | `/cv/` | `"~/cv %"` |
  | `/design-system/` | `"~/system %"` |
  | `/work/booking-engine/` | `"~/work/booking-engine %"` |

  `promptStyle("/cv/")` returns `{ "--prompt": "\"~/cv %\"" }`.

- [ ] **Step 2: Run them and see them fail.** Run: `npx vitest run tests/unit/prompt.test.ts`

- [ ] **Step 3: Implement `promptFor` and `promptStyle` in `src/lib/prompt.ts`**

- [ ] **Step 4: Write the failing e2e test**

  "section headings are prompt lines naming the page, which screen readers don't hear":
  - On `/work/voy/`:
    - `getComputedStyle(h2#problem, "::before").content` contains `~/work/voy %`.
    - `getByRole("heading", { name: "The problem", exact: true })` is visible.
    - Every `figure h2` and `figure h3` has `::before` content `none` or `normal`.
  - On `/cv/`: `getByRole("region", { name: "Experience", exact: true })` exists, and its h2's
    `::before` contains `~/cv %`.

- [ ] **Step 5: Implement the prompt**

  In `globals.css`:

  ```css
  main h2:not(figure h2)::before {
    content: var(--prompt, "~ %") " " / "";
    color: var(--color-text-muted);
    font-weight: var(--weight-regular);
  }
  ```

  The `/ ""` gives the generated text empty alternative text, so it stays out of the accessible
  name. Each page's `<main>` gets `style={promptStyle(path)}`: the case study with its slug, the
  CV and the design system.

- [ ] **Step 6: Run every gate.** Expected: all pass, including every existing
  `getByRole(…, { name })` lookup.

- [ ] **Step 7: Commit**

### Task 9: The block cursor after each headline

**Files:**
- Modify: `src/tokens/tokens.ts`, `src/app/globals.css`
- Test: `tests/unit/tokens.test.ts`, `tests/e2e/site.spec.ts`

**Interfaces:**
- Produces: `tokens.motion = { blink: "1.06s" }`, which becomes the CSS property
  `--motion-blink:1.06s;`.

- [ ] **Step 1: Write the failing tests**

  Unit:
  - Replace "reserves motion for later" with "has the cursor's blink": `tokens.motion` equals
    `{ blink: "1.06s" }`.
  - Replace "writes no motion properties" with a check that the CSS contains
    `--motion-blink:1.06s;`.

  E2E, in the `every page` loop, add
  `${path}'s headline ends in a blinking block cursor that screen readers don't hear`:
  - The h1's `::after` has a computed `width` above 0px, `animationName` `blink` and
    `animationDuration` `1.06s`.
  - The `/` h1's accessible name matches `/Function\.$/`.

  Add "under reduced motion the cursor is solid and still": `/` with
  `emulateMedia({ reducedMotion: "reduce" })`, then `::after` `animationName` is `none` and its
  opacity is `1`.

- [ ] **Step 2: Run them and see them fail**

- [ ] **Step 3: Implement the cursor**

  - In `tokensToCss`, write `--motion-<key>` for each motion entry.
  - In `globals.css`, add the rule below.
  - Replace the "No motion yet" comment on the reduced-motion rule: the cursor blink is the
    site's motion token, and this rule stills it.

  ```css
  main h1::after {
    content: "" / "";
    display: inline-block;
    width: 0.6em;
    height: 0.9em;
    margin-inline-start: 0.15em;
    vertical-align: -0.1em;
    background: currentColor;
    animation: blink var(--motion-blink) step-end infinite;
  }
  @keyframes blink { 50% { opacity: 0; } }
  ```

- [ ] **Step 4: Run every gate.** Expected: all pass.

- [ ] **Step 5: Commit**

### Task 10: The style guide documents the new look

**Files:**
- Modify: `src/app/design-system/page.tsx`, `src/app/design-system/page.module.css`
- Test: `tests/e2e/site.spec.ts`

**Interfaces:**
- Consumes: `tokens.scheme`, `textPairs` with its `scheme` field, `tokens.font.mono`,
  `tokens.weight` and `tokens.motion.blink`.

- [ ] **Step 1: Write the failing tests**

  "documents both colour sets, the font and the terminal touches", on `/design-system/`:
  - The headings "Light" and "Dark" are visible in the Colour section.
  - `#8e90ff` is visible.
  - A table row named "Accent on surface (dark)" shows `6.48:1`.
  - "JetBrains Mono" is visible.
  - `getByText(/\bInter\b/)` has a count of 0.
  - The Motion section shows `1.06s`.
  - A sample prompt heading is visible.

- [ ] **Step 2: Run it and see it fail**

- [ ] **Step 3: Update the page**

  - **Colour.**
    - List the roles in a Light and a Dark set: role name, value and `--color-<role>`, with a
      swatch.
    - Group the contrast table by scheme.
    - The brand swatches stay as they are.
  - **Typography.** JetBrains Mono, the three weights with their uses (400 body, 700 names and
    headings, 800 display and nav), and the font's OFL note.
  - **Terminal.** Add this as a new h3 in Typography: a live sample prompt heading and the
    cursor.
  - **Motion.** The blink and its reduced-motion rule.
  - Remove every "Inter" mention, including in the diagram Values table's `--font-mono` row.

- [ ] **Step 4: Run every gate.** Expected: all pass.

- [ ] **Step 5: Commit**

### Task 11: Check it whole and show it

- [ ] **Step 1: Run every gate one last time**

  Run: `npm run build && npx vitest run && npx playwright test && npm run lint && npx tsc --noEmit`

  Expected: all pass. Report the counts.

- [ ] **Step 2: Take screenshots**

  - Light and dark, at 1440 and 375 wide.
  - Pages: `/`, the blue panel, `/work/voy/` (diagrams), `/cv/` and `/design-system/`.
  - Use a Playwright script over `out/`, with screenshots saved in the session scratchpad.

- [ ] **Step 3: Check the preview**

  - The preview tools cannot switch the colour scheme, so use the Playwright dark screenshots
    for dark mode.
  - Check the light preview and `preview_console` for errors.
  - Tell the owner to switch macOS to Dark to see the dark scheme in the preview.

- [ ] **Step 4: Hand over without merging**

  - Tell the owner what changed and show the screenshots.
  - Name the calls they can change:
    - the 28px first display step
    - the negative footer photo in dark
    - the dark CV avatar
  - Add one note: only the 700 is preloaded. Now that the whole site is mono, the first paint
    also uses the 800 (headline and nav) and the 400 (body), so preloading those may help.
  - Leave merging, deploying and pushing to their go-ahead.
