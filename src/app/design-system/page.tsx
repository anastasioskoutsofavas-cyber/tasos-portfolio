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
import { designSystem as ds } from "@/content/design-system";
import { RichText } from "@/components/RichText";
import { pageMeta } from "@/lib/page-meta";
import s from "./page.module.css";

export const metadata: Metadata = pageMeta("/design-system/", {
  title: ds.title,
  description: ds.description,
});

const c = tokens.color;
const d = tokens.dark;
const tm = tokens.terminal;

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
          <h1>{ds.title}</h1>
          <p className={s.lead}>
            <RichText text={ds.lead} />
          </p>
          <p className={s.note}>{ds.note}</p>
        </header>

        <Section id="window" title={ds.window.title}>
          <p className={s.measure}>
            {ds.window.text}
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
              {ds.window.tokens.map((row) => (
                <tr key={row.token}>
                  <td>
                    <code>{row.token}</code>
                  </td>
                  {"both" in row ? (
                    <td colSpan={2}>
                      <RichText text={row.both} />
                    </td>
                  ) : (
                    <>
                      <td>{row.phone}</td>
                      <td>{row.wide}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section id="colour" title={ds.colour.title}>
          <p className={s.measure}>
            {ds.colour.text}
          </p>
          <h3>{ds.colour.roles.title}</h3>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">Light</th>
                <th scope="col">Dark</th>
              </tr>
            </thead>
            <tbody>
              {ds.colour.roles.rows.map(([name, use, light, dark]) => (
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
          <h3>{ds.colour.contrast.title}</h3>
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
          <h3>{ds.colour.ansi.title}</h3>
          <p className={s.measure}>
            <RichText text={ds.colour.ansi.text} />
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
          <h3>{ds.colour.types.title}</h3>
          <p className={s.measure}>{ds.colour.types.text}</p>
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

        <Section id="type" title={ds.type.title}>
          <p className={s.measure}>
            {ds.type.text}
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
          <h3>{ds.type.weightsTitle}</h3>
          <ul role="list" className={s.weights}>
            {ds.type.weights.map(([name, use]) => (
              <li key={name} style={{ fontWeight: tokens.weight[name] }}>
                {name} {tokens.weight[name]}: {use}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="space" title={ds.space.title}>
          <ul role="list" className={s.space}>
            {Object.entries(tokens.space).map(([name, v]) => (
              <li key={name}>
                <code>--space-{name}</code>
                <span className={s.bar} style={{ width: v }} />
                <span>{v}</span>
              </li>
            ))}
          </ul>
          <p>{ds.space.gutters}</p>
          <p>{ds.space.cards}</p>
        </Section>

        <Section id="focus" title={ds.focus.title}>
          <p className={s.measure}>
            <RichText text={ds.focus.text} />
          </p>
        </Section>

        <Section id="parts" title={ds.parts.title}>
          <p className={s.measure}>
            <RichText text={ds.parts.text} />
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
              {ds.parts.glyphs.map(([k, means]) => (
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
          <h2 id="diagrams">{ds.diagrams.title}</h2>
          <p className={s.lead}>
            <RichText text={ds.diagrams.text} />
          </p>
          <h3>{ds.diagrams.rulesTitle}</h3>
          <ol className={s.rules}>
            {ds.diagrams.rules.map(([lead, rest]) => (
              <li key={lead}>
                <strong>{lead}</strong>
                {rest}
              </li>
            ))}
          </ol>
          <Diagram spec={sample} />
          <h3>{ds.diagrams.valuesTitle}</h3>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Token and value</th>
                <th scope="col">Used for</th>
              </tr>
            </thead>
            <tbody>
              {ds.diagrams.values.map(([name, value, use]) => (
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

        <Section id="motion" title={ds.motion.title}>
          <p className={s.measure}>
            {ds.motion.text}
          </p>
        </Section>

        <Section id="bonus" title={ds.bonus.title}>
          <p className={s.measure}>
            {ds.bonus.text}
          </p>
          <p>
            <Link href="/word-ascii/">{ds.bonus.link}</Link>
          </p>
        </Section>
      </main>
      <Footer />
    </>
  );
}
