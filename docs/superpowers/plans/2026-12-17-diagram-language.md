# Diagram language implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Redraw the AI Code Components drawings in one diagram language, and document that language in /design-system/.

**Architecture:**
- A shared engine, `src/components/drawings/Diagram.tsx`, draws every diagram. It holds the types, `route()`, `checkRules()`, `Diagram`, `Marker`, `Legend` and `Flow`.
- Its styles live in `diagram.module.css`. In a wide container, the steps sit in a subgrid with a band of lines; in a narrow one, they stack.
- The geometry comes from `tokens.diagram`.

**Tech stack:** Next.js 16 static export, React, TypeScript, CSS modules, Vitest, Playwright with axe.

**Spec:** `docs/superpowers/specs/2026-12-17-diagram-language-design.md`

## Global constraints

- Colours only through tokens, never as literals in the drawing files.
- No client name, and no `<img>` in main on /work/voy/.
- Plugin copy says "through Linear and GitHub". It never says "pull request" or "GitHub issue".
- The terminal keeps "corrective brief written", "$ corrective " and "$ build ".
- MoneyFlow and the styles it uses stay unchanged. Check: its screenshots at 375 and 1470 are pixel-identical before and after.
- The tests stay green: `npm run lint && npm test && npm run build && npm run test:e2e`.

## Review focus

1. Text that wraps more than expected (font fallback, 976px container): nothing overlaps, and nothing runs past the figure.
2. Lines meet their markers in the wide layout, at every wide width.
3. Screen readers get every step's kind and every line label as text.
4. On the blue home card, every mark stays visible (3:1 or better).
5. Repeated diagrams on one page (the style guide) produce no duplicate ids.

## Tasks

1. **Tokens.**
   - Add `font.mono` and `diagram { width: 960, band: 112, marker: 32, line: 3, handoff: 2, hairline: 1, dash: "6 4", radius: 2 }`.
   - `tokensToCss` writes `--font-mono` and the `--diagram-*` values, in px where they are lengths.
   - Tests go in tokens.test.ts first.
2. **Engine.**
   - `route(from, to, how)` returns an orthogonal path (M/L/Q) from the side of one marker to the side of the other, plus an arrowhead.
   - `checkRules(diagram)` checks: at most nine steps; mint only on outcomes and on two at most; labels of 14 characters or fewer; unique numbers; every route orthogonal.
   - Unit tests go in tests/unit/diagram.test.ts first.
   - Then `Diagram`, `Marker`, `Legend`, `Flow` and the CSS.
3. **Pipeline and home card.**
   - The e2e tests come first:
     - the phone stack has 7 steps;
     - in each engine diagram at 375, 768, 1024 and 1470, words and labels don't overlap or run past the figure;
     - at 1470, every line's end is within 2px of its target marker;
     - every step has a kind text.
   - Then redraw. `PipelineStrip compact` renders the on-blue SVG from the same data.
4. **Fix loop and agent loop** in the engine, covered by the same e2e tests.
5. **Terminal and plugins.**
   - Skill names get the agent square.
   - The plugin flows use `Flow`.
   - The terminal uses the mono token.
   - The existing tests are kept.
6. **Style guide.**
   - E2e test first: a "Diagrams" h2 with the real legend, a live diagram, the rules and the on-blue note, and no duplicate ids on the page.
   - Then build the section.
7. **Close.**
   - Delete the CSS nothing uses any more.
   - Update the file list in drawings.test.ts.
   - Run the full suite.
   - Take screenshots: each drawing at 375, 1024 and 1470; the home card at 768 and 1440; the style guide section.
   - Check that the booking drawing is pixel-identical.
