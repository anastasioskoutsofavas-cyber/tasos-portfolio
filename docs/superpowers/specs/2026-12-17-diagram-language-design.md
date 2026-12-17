# Diagram language — design

**Why.** The AI Code Components drawings looked generic. Every step was the same rounded white card, the two loops were the same circle drawn twice, and nothing showed who acts or what matters. The owner asked for a diagram language for the drawings, added to the site's style guide. The owner approved the plan and a pipeline mockup on 2026-12-17.

## The language

1. **The shape says who acts.** Each kind of actor has its own shape. Every shape is 32px and carries a step number in a code-style font.

   | Shape | Means |
   |---|---|
   | ink circle | a person |
   | blue square, 2px corners | a skill or agent |
   | outlined diamond | a check |
   | outlined square | a tool that holds work, such as a queue or a store |
   | folded sheet | what it makes |

2. **Tags name the tool.** Small tags in mono capitals, with a hairline border and 2px corners, name where a step happens: Slack, Linear, Figma, Webflow, Ship Studio, GitHub.
3. **Two kinds of line.**
   - Solid blue 3px: it runs on its own.
   - Dashed ink 2px (6 4): a handoff between people and agents.
   - Lines turn only at right angles. Labels are mono capitals of 14 characters or fewer and sit beside a line, never on it. A circular arrow beside a check means it repeats until it passes.
4. **Mint marks the outcome,** on no more than two things in a drawing.
5. **Steps are numbered 01, 02…** The order is the HTML order. Wide drawings use two rows, with a band of lines between them. Text above the band belongs to the top row, which in the pipeline is the people lane. Text below the band belongs to the bottom row. When the drawing is narrower than 960px, it becomes one line going down.
6. **No cards, no shadows, no big rounded corners. At most nine steps.** Words are real HTML text, and the lines are an SVG hidden from screen readers. Each step carries its kind as text, so meaning is never in the shape alone. A legend under each drawing lists only what that drawing uses.

**On the blue panel** (the home card):
- Lines are white: solid for automated, dashed for a handoff.
- People and agents are white shapes.
- Checks are white outlines.
- The outcome stays mint.

## The drawings

- **Pipeline:** two lanes, People and Skills and agents, with seven steps:
  1. Request (a person; Slack)
  2. Figma link (a skill; Figma)
  3. Corrective brief
  4. Build (Webflow, Ship Studio)
  5. Checks (a check that repeats)
  6. Approval (a person; Slack)
  7. Library release (the outcome, mint)

  The 01→02 handoff is labelled EVERY HOUR with a LINEAR tag. The 05→06 handoff is labelled 100%. The same data draws the home card's version.
- **When a check fails:** a loop drawn as a rectangle.
  - Build → Checks → (FAILS) Find why → Write a corrective → back to Build.
  - Checks also lead out (100%) to Approval.
  - Caption, in the owner's words: round again, until 100% on every level.
- **The agent loop:**
  - The task queue (Linear, Slack) → Claude (the brain; Figma, Webflow, Ship Studio) → GitHub (the memory) → Status (the outcome), synced back to the queue.
  - All of it sits in a frame labelled ONE REPO, CONNECTED THROUGH MCP.
- **Terminal and plugins:**
  - Skill names get the small agent square.
  - Each plugin's flow becomes a short line of steps.
  - The terminal uses the mono font token.
- **Style guide:** a new Diagrams section. It renders the real legend, a small live diagram, the six rules and the on-blue mapping, with the values from `tokens.diagram` and `tokens.font`.

## Approaches considered

- **(a) One SVG with text inside it.** Exact, but the text would not be real HTML and would not reflow.
- **(b) HTML text placed at fixed coordinates over an SVG.** It breaks when text wraps differently.
- **(c) Chosen:** a CSS grid at a fixed width of 960px.
  - The columns are subgrid. Rows are: text above, a 112px band of lines, text below.
  - The lines are one SVG in the band only, so their length never depends on how much text there is.
  - Below 960px of container width, the same list stacks into one line, and CSS draws the lines between steps.

## Out of scope

The booking engine drawing (MoneyFlow) keeps its look for now, and its styles are not touched. There is no motion.

## Constraints kept

- No client name.
- Placeholder content only.
- No `<img>`.
- Plugin wording: "through Linear and GitHub", never "pull request" or "GitHub issue".
- The terminal keeps its tested lines.
- Each drawing stays a figure with an h3 and its `data-drawing` name.
