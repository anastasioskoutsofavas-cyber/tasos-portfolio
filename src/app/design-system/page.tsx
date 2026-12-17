import type { Metadata } from "next";
import { tokens } from "@/tokens/tokens";
import { contrast, textPairs } from "@/tokens/contrast";
import { CaseCard } from "@/components/CaseCard";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { PillLink } from "@/components/PillLink";
import { Diagram, DiagramMini } from "@/components/drawings/Diagram";
import { sample } from "@/content/diagrams";
import { caseStudies } from "@/content/case-studies";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Design system",
  description: "The tokens and components this site is built from, rendered from the same source the code uses.",
};

const hexColours = Object.entries(tokens.color).filter(([, v]) => v.startsWith("#"));
const tints = Object.entries(tokens.color).filter(([, v]) => !v.startsWith("#"));

export default function DesignSystemPage() {
  return (
    <>
      <Nav current="system" />
      <main id="main" className={`${s.main} gutter`}>
        <header className={s.header}>
          <h1 className="display">Design system</h1>
          <p className={s.lead}>
            The tokens and components this site is built from. This page is rendered from <code>src/tokens/tokens.ts</code>, the
            same source that writes the site’s CSS custom properties, so the documentation can’t drift from the code.
          </p>
        </header>

        <section aria-labelledby="colour" className={s.section}>
          <h2 id="colour">Colour</h2>
          <ul role="list" className={s.swatches}>
            {hexColours.map(([name, value]) => (
              <li key={name}>
                <span className={s.chip} style={{ background: value }} />
                <strong>{name}</strong>
                <code>{value}</code>
                <code>--color-{name}</code>
              </li>
            ))}
          </ul>
          <h3>Tints</h3>
          <ul role="list" className={s.swatches}>
            {tints.map(([name, value]) => (
              <li key={name}>
                <span className={s.chip} style={{ background: value }} />
                <strong>{name}</strong>
                <code>{value}</code>
              </li>
            ))}
          </ul>
          <h3>Text contrast</h3>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Pair</th>
                <th scope="col">Sample</th>
                <th scope="col">Ratio</th>
                <th scope="col">WCAG</th>
              </tr>
            </thead>
            <tbody>
              {textPairs.map((p) => {
                const ratio = contrast(p.fg, p.bg);
                return (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <td>
                      <span className={s.sample} style={{ color: p.fg, background: p.bg }}>
                        Form &amp; Function
                      </span>
                    </td>
                    <td>{ratio.toFixed(2)}:1</td>
                    <td>{ratio >= 7 ? "AAA" : "AA"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="type" className={s.section}>
          <h2 id="type">Typography</h2>
          <p>Inter, self-hosted at build time. One display style that steps up with the screen width:</p>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">From</th>
                <th scope="col">Size / line height</th>
              </tr>
            </thead>
            <tbody>
              {tokens.type.display.map((d) => (
                <tr key={d.minWidth}>
                  <td>{d.minWidth === 0 ? "Any width" : `${d.minWidth}px`}</td>
                  <td>
                    {d.size} / {d.line}px
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="display">Display: Interested by a systematic approach.</p>
          <p className={s.ui}>UI, 20 / 20, heavy: Work · CV · System</p>
          <p>Body, 16 / 24, medium: Design Engineer who designs and writes the code.</p>
          <p className={s.tag}>Tag, 16 / 24, light, tracked: Design System, Components, Variables</p>
          <h3>Weights</h3>
          <ul role="list" className={s.weights}>
            {Object.entries(tokens.weight).map(([name, w]) => (
              <li key={name} style={{ fontWeight: w }}>
                {name} {w}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="space" className={s.section}>
          <h2 id="space">Space</h2>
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
            Page gutters:{" "}
            {tokens.gutter.map((g) => `${g.start}px from ${g.minWidth === 0 ? "any width" : `${g.minWidth}px`}`).join(", ")}.
          </p>
        </section>

        <section aria-labelledby="shape" className={s.section}>
          <h2 id="shape">Shape and focus</h2>
          <ul role="list" className={s.radii}>
            {Object.entries(tokens.radius).map(([name, v]) => (
              <li key={name}>
                <span style={{ borderRadius: v }} />
                <code>--radius-{name}</code> {v}
              </li>
            ))}
          </ul>
          <p>
            Focus ring: {tokens.focus.width} solid <code>{tokens.focus.color}</code>, {tokens.focus.offset} clear of every link
            and control; on the blue panel it is <code>{tokens.focus.colorOnBlue}</code>. Press Tab to see it.
          </p>
        </section>

        <section aria-labelledby="components" className={s.section}>
          <h2 id="components">Components</h2>
          <h3>Pill link</h3>
          <div className={s.row}>
            <PillLink href="/design-system/">Solid</PillLink>
            <PillLink href="/design-system/" variant="outline">
              Outline
            </PillLink>
          </div>
          <h3>Case card</h3>
          <div className={s.cardDemo}>
            <CaseCard study={caseStudies[0]} />
          </div>
          <h3>Project list item</h3>
          <p>
            On the blue panel. Hover or focus shows the project’s screenshot; a visited project is struck through, as on the
            original site. Offline projects keep their screenshot and lose their link.
          </p>
        </section>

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
              <strong>Blue marks the focus, mint the outcome,</strong> on two things in a drawing at most.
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
              <strong>No shadows, no big rounded corners,</strong> nine boxes and twelve lines at most. Names are Inter; mono is
              for tags, line labels and lane names only.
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
                  ["--font-mono", tokens.font.mono, "Tags, line labels and lane names only; names stay in Inter"],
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
          <h3>On the blue panel</h3>
          <p className={s.measure}>
            On the blue panel, as on the home page’s first card, the same boxes and lines turn white, the focus fills white and
            the outcome stays mint. Names only, no details: the card says the rest.
          </p>
          <div className={s.onBlue}>
            <DiagramMini spec={sample} />
          </div>
        </section>

        <section aria-labelledby="motion" className={s.section}>
          <h2 id="motion">Motion</h2>
          <p>
            Reserved. The site has no motion yet; when it comes, its durations and easings go into <code>tokens.motion</code>{" "}
            so they can be tuned, or switched off for people who ask, in one place.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
