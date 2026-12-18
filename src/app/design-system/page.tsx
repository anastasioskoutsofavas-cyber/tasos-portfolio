import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { tokens } from "@/tokens/tokens";
import { contrast, textPairs } from "@/tokens/contrast";
import { Footer } from "@/components/Footer";
import { Diagram } from "@/components/drawings/Diagram";
import { Choice } from "@/components/term/Choice";
import { InputBox, Message, Result, Status, StatusLine } from "@/components/term/Term";
import { sample } from "@/content/diagrams";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Design system",
  description: "The tokens and components this site is built from, rendered from the same source the code uses.",
};

const c = tokens.color;
const d = tokens.dark;
const tm = tokens.terminal;

/** The colour roles, as each mode sets them. */
const roles: [string, string, string, string][] = [
  ["paper", "The window", c.paper, d.paper],
  ["ink", "Text", c.ink, d.ink],
  ["muted", "Second lines, the grey", c.muted, d.muted],
  ["action", "Links and the one action", c.action, d.action],
  ["desk", "The desk around the window", c.desk, d.desk],
  ["editor", "A drawn terminal’s ground", c.editor, d.editor],
  ["editor-text", "Text on a drawn terminal", c["editor-text"], c["editor-text"]],
];

/** A contrast ratio, written out and kept on the element for checking. */
function Ratio({ fg, bg }: { fg: string; bg: string }) {
  const r = contrast(fg, bg);
  return <span data-ratio={r.toFixed(2)}>{r.toFixed(2)}:1</span>;
}

/** A colour's value beside a small chip of it. */
function Swatch({ value }: { value: string }) {
  return (
    <span className={s.swatch}>
      <span className={s.chip} style={{ background: value }} aria-hidden="true" />
      <code>{value}</code>
    </span>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={s.section}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

export default function DesignSystemPage() {
  return (
    <>
      <main id="main" className={`${s.main} gutter`}>
        <header className={s.header}>
          <h1>Design system</h1>
          <p className={s.lead}>
            The site is one Terminal window, drawn the way Claude Code draws itself, in light and dark. Every value on this page
            is rendered from <code>src/tokens/tokens.ts</code>, the same source that writes the site’s CSS custom properties, so
            the documentation can’t drift from the code, and other frameworks can be fed from the same file.
          </p>
          <p className={s.note}>The look follows macOS Terminal and Claude Code; not affiliated with Apple or Anthropic.</p>
        </header>

        <Section id="window" title="The window">
          <p className={s.measure}>
            On phones the window is the screen. From {tm.wideFrom}px it sits {tm.wide.inset}px in from the browser’s edges on a
            grey desk, with {tm.wide.radius}px corners and a {tm.wide.border}px outline. Its title bar is {tm.bar}px tall: the
            close, minimise and zoom lights, the page’s path as the title, and the sections.
          </p>
          <div className={s.window} aria-hidden="true">
            <div className={s.windowBar}>
              <span className={s.windowLights}>
                <i />
                <i />
                <i />
              </span>
              <span className={s.windowTitle}>~/system — zsh</span>
            </div>
            <p className={s.windowBody}>
              <span>{tm.prompt}</span> npm run build
            </p>
          </div>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">Phone</th>
                <th scope="col">From {tm.wideFrom}px</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>--term-inset</code></td>
                <td>{tm.phone.inset}px</td>
                <td>{tm.wide.inset}px</td>
              </tr>
              <tr>
                <td><code>--term-radius</code></td>
                <td>{tm.phone.radius}px</td>
                <td>{tm.wide.radius}px</td>
              </tr>
              <tr>
                <td><code>--term-border</code></td>
                <td>{tm.phone.border}px</td>
                <td>{tm.wide.border}px</td>
              </tr>
              <tr>
                <td><code>--term-bar</code></td>
                <td colSpan={2}>{tm.bar}px, also the sections’ tap height</td>
              </tr>
              <tr>
                <td><code>--term-light</code></td>
                <td colSpan={2}>
                  {tm.light}px lights, {tm.lightGap}px apart: <code>{tokens.window.close}</code> <code>{tokens.window.minimise}</code>{" "}
                  <code>{tokens.window.zoom}</code>
                </td>
              </tr>
              <tr>
                <td><code>--term-prompt</code></td>
                <td colSpan={2}>
                  <code>{tm.prompt}</code>, before every heading
                </td>
              </tr>
            </tbody>
          </table>
        </Section>

        <Section id="colour" title="Colour">
          <p className={s.measure}>
            Black and white, and one action colour, cyan. Highlighting is the colour of the letters, never a block.
            The site is light until you switch dark mode on with the moon in the title bar; your choice is kept for your next
            visit. Dark mode keeps every name: only the values change.
          </p>
          <h3>Roles, in light and dark</h3>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">Light</th>
                <th scope="col">Dark</th>
              </tr>
            </thead>
            <tbody>
              {roles.map(([name, use, light, dark]) => (
                <tr key={name}>
                  <td>
                    <code>--color-{name}</code>
                    <br />
                    {use}
                  </td>
                  <td>
                    <Swatch value={light} />
                  </td>
                  <td>
                    <Swatch value={dark} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Text contrast</h3>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Mode</th>
                <th scope="col">Pair</th>
                <th scope="col">Sample</th>
                <th scope="col">Ratio</th>
              </tr>
            </thead>
            <tbody>
              {textPairs.map((p) => (
                <tr key={p.mode + p.name}>
                  <td>{p.mode}</td>
                  <td>{p.name}</td>
                  <td>
                    <span className={s.sample} style={{ color: p.fg, background: p.bg }}>
                      Form &amp; Function
                    </span>
                  </td>
                  <td>
                    <Ratio fg={p.fg} bg={p.bg} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Claude Code’s colours</h3>
          <p className={s.measure}>
            The dark shade is the one Claude Code draws in a dark terminal; the light shade is the same hue, darkened to pass on
            white. Written as <code>--ansi-*</code>; a dark surface takes the <code>on-dark</code> class and gets the editor’s ground
            and the dark shades.
          </p>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Colour</th>
                <th scope="col">Light, on white</th>
                <th scope="col">Dark, on the dark page and a drawn terminal</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(tokens.ansi).map(([name, v]) => (
                <tr key={name}>
                  <td>
                    <code>--ansi-{name}</code>
                  </td>
                  <td>
                    <Swatch value={v.light} /> <Ratio fg={v.light} bg={c.paper} />
                  </td>
                  <td>
                    <Swatch value={v.dark} /> <Ratio fg={v.dark} bg={d.paper} /> <Ratio fg={v.dark} bg={d.editor} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Project types</h3>
          <p className={s.measure}>Each type in one of Claude Code’s colours, always written out, so colour is never the only sign.</p>
          <div className={s.typesPair}>
            {(["light", "pane"] as const).map((where) => (
              <ul key={where} className={`${s.types} ${where === "pane" ? `${s.pane} on-dark` : ""}`} aria-label={`Project types ${where === "pane" ? "on a drawn terminal" : "on the window"}`}>
                {Object.entries(tokens.kind).map(([type, name]) => (
                  <li key={type}>
                    <span style={{ color: `var(--kind-${type})` }}>{type}</span> <span className={s.note}>{name}</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </Section>

        <Section id="type" title="Type">
          <p className={s.measure}>
            JetBrains Mono, self-hosted, for every word, in one size: {tokens.type.body.size}/{tokens.type.body.line}px, from
            the list to the CV. A page’s title, and a card’s symbol, is its double, {tokens.type.display[0].size}/
            {tokens.type.display[0].line}px, as a terminal draws big letters. Headings are prompt lines, told apart by their
            prompt, weight and colour, never by size. The window on the desk keeps its own {tokens.terminal.window.size}/
            {tokens.terminal.window.line}px. The hero is the terminal zoomed in, as Terminal’s Bigger does, in medium so its
            words stay clear of the portrait:
          </p>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">From</th>
                <th scope="col">Hero size / line height</th>
              </tr>
            </thead>
            <tbody>
              {tokens.type.hero.map((h) => (
                <tr key={h.minWidth}>
                  <td>{h.minWidth === 0 ? "Any width" : `${h.minWidth}px`}</td>
                  <td>
                    {h.size} / {h.line}px
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Weights</h3>
          <ul role="list" className={s.weights}>
            {(
              [
                ["light", "The portrait’s letters in dark mode"],
                ["regular", "Every word, and the portrait’s letters"],
                ["medium", "The hero"],
                ["bold", "Names and headings"],
                ["heavy", "Page titles"],
              ] as const
            ).map(([name, use]) => (
              <li key={name} style={{ fontWeight: tokens.weight[name] }}>
                {name} {tokens.weight[name]}: {use}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="space" title="Space">
          <ul role="list" className={s.space}>
            {Object.entries(tokens.space).map(([name, v]) => (
              <li key={name}>
                <code>--space-{name}</code>
                <span className={s.bar} style={{ width: v }} />
                <span>{v}</span>
              </li>
            ))}
          </ul>
          <p>
            Gutters inside the window, the same on both sides:{" "}
            {tokens.gutter.map((g) => `${g.start}px from ${g.minWidth === 0 ? "any width" : `${g.minWidth}px`}`).join(", ")}.
          </p>
          <p>
            The work as cards:{" "}
            {tokens.cards.map((c, i) => `${c.columns}${i === 0 ? " columns" : ""} from ${c.minWidth === 0 ? "any width" : `${c.minWidth}px`}`).join(", ")}.
          </p>
        </Section>

        <Section id="focus" title="Focus">
          <p className={s.measure}>
            Every link and control shows a {tokens.focus.width} ring, {tokens.focus.offset} clear of it: <code>{tokens.focus.color}</code>{" "}
            on the window, <code>{tokens.focus.colorOnBlue}</code> on the dark terminal, <code>{d.ink}</code> in dark mode. Tap
            areas are 44px. Press Tab to see it.
          </p>
        </Section>

        <Section id="parts" title="Claude Code’s parts">
          <p className={s.measure}>
            The pieces Claude Code draws itself from, as components in <code>src/components/term/</code>. Their glyphs come from{" "}
            <code>tokens.claude.glyph</code>; they are decoration, so screen readers skip them and the words carry the meaning.
          </p>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Glyph</th>
                <th scope="col">Token</th>
                <th scope="col">Means</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["message", "A message: an answer, or what was done"],
                  ["status", "A status word, while something runs"],
                  ["prompt", "The input, and the option in hand"],
                  ["result", "A result, under its message"],
                  ["done", "Done"],
                  ["fail", "Failed"],
                ] as const
              ).map(([k, means]) => (
                <tr key={k}>
                  <td aria-hidden="true">{tokens.claude.glyph[k]}</td>
                  <td>
                    <code>--glyph-{k}</code>
                  </td>
                  <td>{means}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className={s.parts}>
            <h3>Message and result</h3>
            <Message>
              <p>Designed and built samothraki.com, its booking engine included.</p>
            </Message>
            <Result>Read the case study: Booking engine</Result>
            <Message tone="green">
              <p>Build passed: 140 tests.</p>
            </Message>
            <h3>Status</h3>
            <Status word="Building…" note="esc to stop" />
            <h3>Input and status line</h3>
            <InputBox>
              <span className={s.note}>Type a question or a command</span>
            </InputBox>
            <StatusLine
              label="Status line"
              items={[
                { text: "written answers", tone: "yellow" },
                { text: "~/system", tone: "cyan" },
                { text: "light and dark", tone: "green" },
                { text: "? for help" },
              ]}
            />
            <h3>A question</h3>
            <Choice
              name="sample-topic"
              question="What’s it about?"
              options={[
                { value: "role", label: "A role" },
                { value: "project", label: "Project or contract work" },
                { value: "question", label: "A question" },
              ]}
              other={{ label: "Other", name: "sample-topic-other" }}
            />
          </div>
        </Section>

        <section aria-labelledby="diagrams" className={s.section}>
          <h2 id="diagrams">Diagrams</h2>
          <p className={s.lead}>
            The language the case-study drawings are drawn in. Everything below is the real component from{" "}
            <code>src/components/drawings/Diagram.tsx</code>, and its geometry comes from <code>tokens.diagram</code>, so a
            drawing can’t drift from this page.
          </p>
          <h3>Rules</h3>
          <ol className={s.rules}>
            <li>
              <strong>Boxes say who acts.</strong> A white box is a skill, an agent, a check or a tool; a grey box is a person.
              Each box says its kind in words too, so meaning never sits in a fill alone.
            </li>
            <li>
              <strong>Black marks the focus, the main colour the outcome,</strong> in its letters and its line, never a fill: two things in a drawing at most.
            </li>
            <li>
              <strong>Tags name the tool.</strong> Small mono capitals with a hairline border say where a step happens: Slack,
              Linear, Figma, Webflow, Ship Studio, GitHub.
            </li>
            <li>
              <strong>Lanes say where it happens,</strong> named down the left. From 960px wide a drawing is a board of lanes;
              narrower, the same boxes stack into one column, with the full sentence in each.
            </li>
            <li>
              <strong>Two kinds of line.</strong> Solid is the flow; dashed records it somewhere. Lines are muted ink, turn only at
              right angles and meet a box on its edge; a label sits beside its line on a paper mask, never on it.
            </li>
            <li>
              <strong>No shadows, no big rounded corners,</strong> nine boxes and twelve lines at most. Every word is JetBrains Mono,
              as on the rest of the site.
            </li>
          </ol>
          <Diagram spec={sample} />
          <h3>Values</h3>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Token and value</th>
                <th scope="col">Used for</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["--diagram-box", `${tokens.diagram.box}px`, `A box’s height; ${tokens.diagram.tags}px more with a tag row`],
                  ["--diagram-lane", `${tokens.diagram.lane}px`, "The column of lane names"],
                  ["--diagram-pad", `${tokens.diagram.pad}px`, "Room above and below the tallest box in a lane"],
                  ["--diagram-line", `${tokens.diagram.line}px`, "Every line, in muted ink"],
                  ["--diagram-dash", tokens.diagram.dash, "A dashed line’s dash and gap: it records, rather than flows"],
                  ["--diagram-arrow", `${tokens.diagram.arrow}px`, "An arrowhead’s length"],
                  ["--diagram-radius", `${tokens.diagram.radius}px`, "A box’s corners"],
                  ["--diagram-width", `${tokens.diagram.width}px`, "The board’s width, and where a drawing switches from stacked to lanes"],
                  ["--color-muted", tokens.color.muted, "Second lines, lines and lane names"],
                  ["--font-mono", tokens.font.mono, "Every word in a drawing, as everywhere on the site"],
                ] as const
              ).map(([name, value, use]) => (
                <tr key={name}>
                  <td>
                    <code className={s.token}>{name}</code>
                    <br />
                    <code>{value}</code>
                  </td>
                  <td>{use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <Section id="motion" title="Motion">
          <p className={s.measure}>
            The command line types its suggestions at {tm.typing.type}ms a letter and holds each for {tm.typing.hold}ms; its cursor
            is a {tm.cursor.width} bar that blinks every {tm.cursor.blink}. The portrait decodes in, glitches quietly, and under the
            pointer lights the words around it in the site’s colours, one for each kind of word, and the word it is on in cyan.
            Reduced motion stops all of it: one still frame, one still suggestion.
          </p>
        </Section>

        <Section id="bonus" title="Bonus: the Word-ASCII skill">
          <p className={s.measure}>
            Turn any photo into a picture drawn with your own words, like the portrait on the home page: your name, your
            headline, your skills and the companies you’ve worked with. It’s a free skill for Claude and Claude Code.
          </p>
          <p>
            <Link href="/word-ascii/">Get the Word-ASCII skill</Link>
          </p>
        </Section>
      </main>
      <Footer />
    </>
  );
}
