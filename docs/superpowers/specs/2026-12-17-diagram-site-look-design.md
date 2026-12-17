# Diagrams in the site look: one style for every diagram

Date: 2026-12-17. Status: approved by the owner ("the site look, port it into the site and deploy … we do need
to follow one style for all the site when it comes to diagrams").

## Intent

The owner picked option 1 of three looks drawn with the diagram-design skill: boxes in lanes, thin ink lines,
one blue focus, mint for the outcome, Inter for words and mono for tags and line labels. Every diagram on the
site moves to that look, so the site has one diagram style: the AI Code Components drawings, the booking
engine's money flow, the small flows in the plugin and terminal drawings, the home card on the blue panel and
the Diagrams section of the style guide.

## Goals

- One look everywhere: boxes, not markers. The fill says who acts: white for a skill, agent, check or tool;
  grey for a person; blue for the one focus (the memory); mint for the outcome. Two highlights at most.
- Lines in one muted ink: solid is the flow, dashed is a record kept (logged to the memory). Right angles only,
  rounded corners, arrowheads as paths. A label sits beside its line on a paper mask, never on it.
- Lanes with names in a 96px column, as many as a drawing needs (the main flow has three: People, GitHub the
  memory, Skills and agents).
- Site limits kept: words are real HTML text at the site's sizes (names 14px Inter semibold, sub-lines 13px
  Inter, tags and labels 11px mono); below 960px of width a drawing stacks into one column of boxes with the
  full detail; no Google Fonts; axe clean; no colour literals in the drawings.

## Non-goals and anti-goals

- No motion. No hover-only facts. No pictures of diagrams (no PNG or SVG files): the drawings stay code.
- Never a client name, screen or colour in the AI Code Components drawings (placeholder content only).
- Booking engine wording rules hold: "a commission set per stay", guests "can book and pay", "never
  double-booked", the old system not named, no claims of real bookings, money or payouts.

## Approaches

1. **Port the look into the site's own engine (chosen).** Each drawing stays data (a spec) that one engine
   lays out: boxes placed on a 960px board in lanes, lines routed between box edges, the same list stacking on
   narrow screens. Keeps real text, the stacked phone layout, tests on the geometry and one source of truth.
2. **Ship the skill's SVG files as pictures.** Fastest, but a fixed 960px picture scrolls or shrinks on a phone,
   its words are not page text, and each drawing would drift from the next.
3. **Restyle the old marker engine with boxes.** The old two-row band cannot hold three lanes, wide boxes or
   lines that start and end on box edges, so the look would only be half there.

## Decisions

- Each step names its lane and its place on the board (`x`, `w`, in px on a 4px grid). Box height follows its
  contents: 60px, 80px with a tag row, 100px with a second sub-line; a lane is its tallest box plus 24px above
  and below.
- Wide boxes show the name, a short sub-line and the tags. The full sentence (`detail`) shows when stacked and is
  read to screen readers on wide screens too. The case-study prose carries the same facts.
- Sub-lines are Inter, not mono (the site's rule: mono only for technical labels). A deliberate change from
  option 1.
- A line runs straight when its two boxes share some width, else it turns once (across first, or down first).
  `x` pins where it meets the boxes, so several lines on one box edge sit apart (12px at least).
- Step numbers, shapes and the repeat sign are retired; "until 100%" says the repeat in words.
- A new colour token, `muted` (#4f4b5c), for sub-lines, lines and lane names: 7.6:1 on paper. `ink-60` is too
  light on the grey and blue fills.
- The main flow takes option 1's nine boxes and eleven lines, including the Figma loop. The separate "When
  Figma isn't ready" drawing stays, because it says what the check looks at.
- The booking engine's money flow becomes a spec with three lanes (Payment, Where it goes, The nights) and a
  two-way line for calendars kept in step.
- The home card draws the same boxes and lines in white on the blue panel, with names only.

## Left to the builder

Exact box widths (measured from the real text), label sides, the stacked layout's spacing, and the checks the
engine runs on every spec (fits, overlaps, attach spacing, labels clear of boxes and other lines).
