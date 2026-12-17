import type { CSSProperties, ReactNode } from "react";
import { tokens } from "@/tokens/tokens";
import {
  KIND_WORDS,
  LABEL_INSET,
  geometry,
  joins,
  labelOffset,
  route,
  type DiagramSpec,
  type Join,
  type Kind,
} from "@/lib/diagram";
import d from "./diagram.module.css";
import s from "./drawings.module.css";

const D = tokens.diagram;
const two = (i: number) => String(i + 1).padStart(2, "0");
const vars = (v: Record<string, string | number>) => v as CSSProperties;

/** The marker's shape says who acts: a person, a skill or agent, a check, a tool that holds work, what it makes. */
export function Shape({ kind, focal }: { kind: Kind; focal?: boolean }) {
  switch (kind) {
    case "person":
      return <circle cx="16" cy="16" r="16" className={d.fillInk} />;
    case "agent":
      return <rect width="32" height="32" rx="2" className={d.fillBlue} />;
    case "check":
      return <path d="M16 1L31 16L16 31L1 16Z" className={d.outline} />;
    case "tool":
      return <rect x="1" y="1" width="30" height="30" rx="2" className={d.outline} />;
    case "made":
      return (
        <>
          <path d="M3 1H22L29 8V31H3Z" className={focal ? d.focal : d.outline} />
          <path d="M22 1V8H29" className={d.fold} />
        </>
      );
  }
}

function Repeat() {
  return (
    <svg viewBox="0 0 16 16" className={d.repeat} focusable="false">
      <path d="M13.5 8.5A5.5 5.5 0 1 1 11.6 3.7" />
      <path d="M12.5 0.5V4.5H8.5" />
    </svg>
  );
}

/** A marker: its shape, and its step number in mono. Decorative: the step says its kind in words. */
export function Marker({ kind, focal, n, size = D.marker, repeats }: { kind: Kind; focal?: boolean; n?: string; size?: number; repeats?: boolean }) {
  return (
    <span className={d.marker} data-kind={kind} data-part="marker" style={vars({ "--size": `${size}px` })} aria-hidden="true">
      <svg viewBox="0 0 32 32" className={d.shape} focusable="false">
        <Shape kind={kind} focal={focal} />
      </svg>
      {n && <b>{n}</b>}
      {n && <i className={d.tip} />}
      {repeats && <Repeat />}
    </span>
  );
}

/** Where a step happens: tool names as small mono tags. */
export function Tags({ tools }: { tools: string[] }) {
  return (
    <ul className={d.tags} role="list">
      {tools.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

/** The key under a drawing: only the shapes and lines that drawing uses. */
export function Legend({ spec }: { spec: Pick<DiagramSpec, "steps" | "lines"> }) {
  const has = (k: Kind) => spec.steps.some((st) => st.kind === k);
  const kinds: [Kind, string][] = [
    ["person", "A person"],
    ["agent", "A skill or agent"],
    ["check", "A check"],
    ["tool", "A tool that holds the work"],
    ["made", "What it makes"],
  ];
  const lineKinds: [Join, string][] = [
    ["auto", "Runs on its own"],
    ["handoff", "A handoff"],
  ];
  const tools = spec.steps.some((st) => st.tools?.length) || spec.lines.some((l) => l.tools?.length);
  return (
    <ul className={d.legend} role="list" aria-label="Key">
      {kinds.filter(([k]) => has(k)).map(([k, words]) => (
        <li key={k}>
          <Marker kind={k} focal={k === "made" && spec.steps.some((st) => st.focal)} size={16} />
          {words}
        </li>
      ))}
      {tools && (
        <li>
          <span className={d.tag}>Tool</span>
          Where it happens
        </li>
      )}
      {lineKinds.filter(([j]) => spec.lines.some((l) => l.kind === j)).map(([j, words]) => (
        <li key={j}>
          <svg viewBox="0 0 24 8" className={d.keyLine} aria-hidden="true" focusable="false">
            <g className={j === "auto" ? d.auto : d.handoff}>
              <path d="M0 4H24" />
            </g>
          </svg>
          {words}
        </li>
      ))}
      {spec.steps.some((st) => st.repeats) && (
        <li>
          <span className={d.keyRepeat} aria-hidden="true">
            <Repeat />
          </span>
          Repeats until it passes
        </li>
      )}
    </ul>
  );
}

/**
 * A diagram in the language. Wide containers get the board: text above, a band of lines, text below.
 * Narrow ones get the same list stacked into one line. The words are HTML; the lines are a hidden SVG.
 */
export function Diagram({ spec, children }: { spec: DiagramSpec; children?: ReactNode }) {
  const g = geometry(spec);
  const join = joins(spec);
  const { steps, lines } = spec;
  return (
    <figure className={s.drawing} data-drawing={spec.name}>
      <h3 className={s.title}>{spec.title}</h3>
      {children}
      <div className={d.diagram}>
        {spec.frame && <p className={d.frameLabel}>{spec.frame}</p>}
        <div
          className={d.board}
          data-framed={spec.frame ? "" : undefined}
          data-lanes={spec.lanes ? "" : undefined}
          style={vars({ "--cols": spec.cols, "--lane": `${g.lane}px`, "--cw": `${g.cw}px` })}
        >
          <svg className={d.wires} viewBox={`0 0 ${g.inner} ${D.band}`} aria-hidden="true" focusable="false">
            {spec.lanes && <path d={`M0 ${D.band / 2}H${g.inner}`} className={d.laneRule} />}
            {lines.map((l) => {
              const r = route(steps[l.from], steps[l.to], g, l.turn);
              return (
                <g key={`${l.from}-${l.to}`} className={l.kind === "auto" ? d.auto : d.handoff} data-from={l.from} data-to={l.to}>
                  <path d={r.d} />
                  <path d={r.head} className={d.head} />
                </g>
              );
            })}
          </svg>
          {spec.lanes && (
            <>
              <span className={d.lane} data-row="top" aria-hidden="true">
                {spec.lanes.top}
              </span>
              <span className={d.lane} data-row="bottom" aria-hidden="true">
                {spec.lanes.bottom}
              </span>
            </>
          )}
          <ol className={d.steps}>
            {steps.map((st, i) => {
              const into = lines.filter((l) => l.to === i && l.from < i && l.label);
              const back = lines.filter((l) => l.from === i && l.to < i);
              return (
                <li
                  key={st.name}
                  className={d.step}
                  data-row={st.row}
                  data-kind={st.kind}
                  data-join={join[i]}
                  data-out={join[i + 1]}
                  style={{ gridColumn: st.col + 1 }}
                >
                  {into.map((l) => (
                    <div key={l.from} className={d.label} data-part="label" style={vars({ "--offset": `${labelOffset(spec, l, g)}px` })}>
                      <span>{l.label}</span>
                      {l.from !== i - 1 && (
                        <>
                          {" "}
                          <span className={d.from} data-part="from">
                            from {steps[l.from].name}
                          </span>
                        </>
                      )}
                      {l.tools && <Tags tools={l.tools} />}
                    </div>
                  ))}
                  <Marker kind={st.kind} focal={st.focal} n={two(i)} repeats={st.repeats} />
                  <div className={d.words} data-part="words">
                    <span className={d.kind} data-part="kind">
                      {st.as ?? KIND_WORDS[st.kind]}
                    </span>
                    <strong className={d.name}>{st.name}</strong>
                    {st.detail && <span className={d.detail}>{st.detail}</span>}
                    {st.tools && <Tags tools={st.tools} />}
                  </div>
                  {back.map((l) => {
                    const r = route(st, steps[l.to], g, l.turn);
                    const beside = r.labelCol === st.col;
                    return (
                      <div
                        key={l.to}
                        className={d.label}
                        data-part={beside ? "label" : "note"}
                        data-beside={beside ? "" : undefined}
                        style={vars({ "--offset": `${LABEL_INSET}px` })}
                      >
                        <span>Back to {steps[l.to].name}</span>
                      </div>
                    );
                  })}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <Legend spec={spec} />
      {spec.caption && <p className={s.caption}>{spec.caption}</p>}
    </figure>
  );
}

/** A short flow in a plugin's drawing: small markers joined by one kind of line. */
export function Flow({ steps, join = "auto" }: { steps: { name: string; kind: Kind; as?: string }[]; join?: Join }) {
  return (
    <ol className={d.flow} data-join={join}>
      {steps.map((st) => (
        <li key={st.name}>
          <Marker kind={st.kind} size={20} />
          <span data-part="kind">{st.as ?? KIND_WORDS[st.kind]}</span>{" "}
          <span>{st.name}</span>
        </li>
      ))}
    </ol>
  );
}

/** The home card's version, on the blue panel: shapes, lines and names only, drawn from the same data. */
export function DiagramMini({ spec }: { spec: DiagramSpec }) {
  const g = geometry({ cols: spec.cols });
  return (
    <svg viewBox={`0 -40 ${g.inner} ${D.band + 80}`} className={d.mini} aria-hidden="true" focusable="false">
      {spec.lines.map((l) => {
        const r = route(spec.steps[l.from], spec.steps[l.to], g, l.turn);
        return (
          <g key={`${l.from}-${l.to}`} className={l.kind === "auto" ? d.auto : d.handoff}>
            <path d={r.d} />
            <path d={r.head} className={d.head} />
          </g>
        );
      })}
      {spec.steps.map((st, i) => (
        <g key={st.name} data-kind={st.kind} transform={`translate(${g.x(st.col) - D.marker / 2} ${g.y(st.row) - D.marker / 2})`}>
          <Shape kind={st.kind} focal={st.focal} />
          <text x="16" y="20" className={d.miniNum}>
            {two(i)}
          </text>
          <text x="0" y={st.row === "top" ? -12 : D.marker + 24} className={d.miniName}>
            {st.name}
          </text>
        </g>
      ))}
    </svg>
  );
}
