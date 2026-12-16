import type { Metadata } from "next";
import { tokens } from "@/tokens/tokens";
import { contrast, textPairs } from "@/tokens/contrast";
import { CaseCard } from "@/components/CaseCard";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { PillLink } from "@/components/PillLink";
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
