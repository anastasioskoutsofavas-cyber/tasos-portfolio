import type { CSSProperties, ReactNode } from "react";
import {
  KIND_WORDS,
  hasTags,
  joins,
  labelBox,
  layout,
  notes,
  route,
  subLines,
  tone,
  type DiagramSpec,
  type Join,
  type Kind,
  type Layout,
  type Note,
  type Step,
  type Tone,
} from "@/lib/diagram";
import d from "./diagram.module.css";
import s from "./drawings.module.css";

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const px = (n: number) => `${n}px`;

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

/** A small box with a name only: a step in a plugin's flow, or a skill in the terminal's list. */
export function Chip({
  name,
  kind,
  as,
  focal,
}: {
  name: string;
  kind: Kind;
  as?: string;
  focal?: boolean;
}) {
  return (
    <span
      className={d.chip}
      data-part="box"
      data-kind={kind}
      data-tone={tone({ name, kind, focal, lane: 0, x: 0, w: 0 })}
    >
      <span className={d.kind} data-part="kind">
        {as ?? KIND_WORDS[kind]}
      </span>{" "}
      {name}
    </span>
  );
}

function Swatch({ tone: t }: { tone: Tone }) {
  return <span className={d.swatch} data-tone={t} aria-hidden="true" />;
}

function KeyLine({ kind, both }: { kind: Join; both?: boolean }) {
  return (
    <svg
      viewBox="0 0 28 8"
      className={d.keyLine}
      aria-hidden="true"
      focusable="false"
    >
      <g className={kind === "logged" ? d.logged : d.flow}>
        <path d={both ? "M8 4H20" : "M0 4H20"} />
        <path d="M28 4L20 0.5L20 7.5Z" className={d.head} />
        {both && <path d="M0 4L8 0.5L8 7.5Z" className={d.head} />}
      </g>
    </svg>
  );
}

/** The key under a drawing: only the boxes and lines that drawing uses. */
export function Legend({
  spec,
}: {
  spec: Pick<DiagramSpec, "steps" | "lines" | "logged">;
}) {
  const tones = new Set(spec.steps.map(tone));
  const focus = spec.steps.find((st) => tone(st) === "focus");
  const words: [Tone, string][] = [
    ["step", "A step"],
    ["person", "A person"],
    ["focus", focus?.name ?? ""],
    ["outcome", "What it makes"],
  ];
  const tags = hasTags(spec) || spec.lines.some((l) => l.tools?.length);
  return (
    <ul className={d.legend} role="list" aria-label="Key">
      {words
        .filter(([t]) => tones.has(t))
        .map(([t, w]) => (
          <li key={t}>
            <Swatch tone={t} />
            <span>{w}</span>
          </li>
        ))}
      {tags && (
        <li>
          <span className={d.tag}>Tool</span>
          <span>Where it happens</span>
        </li>
      )}
      {spec.lines.some((l) => (l.kind ?? "flow") === "flow" && !l.both) && (
        <li>
          <KeyLine kind="flow" />
          <span>The flow</span>
        </li>
      )}
      {spec.lines.some((l) => l.kind === "logged") && (
        <li>
          <KeyLine kind="logged" />
          <span>{spec.logged ?? "Logged"}</span>
        </li>
      )}
      {spec.lines.some((l) => l.both) && (
        <li>
          <KeyLine kind="flow" both />
          <span>Both ways</span>
        </li>
      )}
    </ul>
  );
}

/** A line's words: beside its line on a wide board; above or below its step when the drawing stacks. */
function NoteText({
  spec,
  note,
  owner,
  L,
}: {
  spec: DiagramSpec;
  note: Note;
  owner: number;
  L: Layout;
}) {
  const { line, place } = note;
  const box = L.boxes[owner];
  const r = labelBox(spec, line, L);
  const other =
    place === "out" ? spec.steps[line.to].name : spec.steps[line.from].name;
  let style: CSSProperties | undefined;
  if (r) {
    const at = { "--ly": px(r.y - box.y), "--lh": px(r.h) };
    if (r.side === "left")
      style = vars({ ...at, "--lr": px(box.x + box.w - (r.x + r.w)) });
    else if (r.side === "above")
      style = vars({ ...at, "--lx": px(r.x + r.w / 2 - box.x) });
    else style = vars({ ...at, "--lx": px(r.x - box.x) });
  }
  return (
    <div
      className={d.label}
      data-part={line.label ? "label" : "note"}
      data-side={r?.side}
      data-place={place}
      style={style}
    >
      {line.label && <span className={d.word}>{line.label}</span>}
      {place !== "join" && (
        <span className={d.from} data-part="from">
          {line.label ? ", " : ""}
          {place === "out" ? `to ${other}` : `from ${other}`}
        </span>
      )}
      {line.tools && <Tags tools={line.tools} />}
    </div>
  );
}

/** A step's box. `children` are the words of lines that start or end here without joining the next step. */
function Box({
  st,
  tags,
  children,
}: {
  st: Step;
  tags: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={d.box}
      data-part="box"
      data-kind={st.kind}
      data-tone={tone(st)}
    >
      <i className={d.tip} aria-hidden="true" />
      <span className={d.top} data-tags={tags ? "" : undefined}>
        <span className={d.kind} data-part="kind">
          {st.as ?? KIND_WORDS[st.kind]}
        </span>
        {st.tools && <Tags tools={st.tools} />}
      </span>
      <strong className={d.name}>{st.name}</strong>
      {subLines(st).map((line) => (
        <span
          key={line}
          className={d.sub}
          aria-hidden={st.detail ? "true" : undefined}
        >
          {line}
        </span>
      ))}
      {st.detail && <span className={d.detail}>{st.detail}</span>}
      {children}
    </div>
  );
}

/**
 * A diagram in the language. A wide container (960px and up) gets the board: boxes placed in lanes, with
 * the lines in a hidden SVG behind them. Narrower ones get the same list stacked into one column.
 */
export function Diagram({
  spec,
  children,
}: {
  spec: DiagramSpec;
  children?: ReactNode;
}) {
  const L = layout(spec);
  const join = joins(spec);
  const owned = notes(spec);
  const tags = hasTags(spec);
  const { steps, lines } = spec;
  const rules = spec.lanes ? [0, ...L.lanes.map((l) => l.y + l.h)] : [];
  return (
    <figure className={`${s.drawing} ${d.figure}`} data-drawing={spec.name}>
      <div className={d.window}>
        <div className={d.windowBar}>
          <span className={d.lights} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <h3 className={`${s.title} ${d.windowTitle}`}>{spec.title}</h3>
        </div>
        {children}
        <div className={d.diagram}>
          {spec.frame && <p className={d.frameLabel}>{spec.frame}</p>}
          <div
            className={d.board}
            data-framed={spec.frame ? "" : undefined}
            data-lanes={spec.lanes ? "" : undefined}
            style={vars({ "--w": px(L.width), "--h": px(L.height) })}
          >
            <svg
              className={d.wires}
              viewBox={`0 0 ${L.width} ${L.height}`}
              aria-hidden="true"
              focusable="false"
            >
              {rules.map((y, i) => (
                <path
                  key={y}
                  d={`M0 ${y}H${L.width}`}
                  className={d.rule}
                  data-outer={
                    i === 0 || i === rules.length - 1 ? "" : undefined
                  }
                />
              ))}
              {spec.lanes && (
                <path
                  d={`M${L.label} 0V${L.height}`}
                  className={d.rule}
                  data-outer=""
                />
              )}
              {lines.map((l) => {
                const r = route(spec, l, L);
                return (
                  <g
                    key={`${l.from}-${l.to}`}
                    className={l.kind === "logged" ? d.logged : d.flow}
                    data-from={l.from}
                    data-to={l.to}
                    data-both={l.both ? "" : undefined}
                  >
                    <path d={r.d} />
                    {r.heads.map((h) => (
                      <path key={h} d={h} className={d.head} />
                    ))}
                  </g>
                );
              })}
            </svg>
            {spec.lanes?.map((lane, i) => (
              <span
                key={lane}
                className={d.lane}
                aria-hidden="true"
                style={vars({
                  "--y": px(L.lanes[i].y),
                  "--lh": px(L.lanes[i].h),
                })}
              >
                {lane}
              </span>
            ))}
            <ol className={d.steps}>
              {steps.map((st, i) => {
                const b = L.boxes[i];
                const both = lines.some(
                  (l) => l.from === i - 1 && l.to === i && l.both,
                );
                return (
                  <li
                    key={st.name}
                    className={d.step}
                    data-join={join[i]}
                    data-out={join[i + 1]}
                    data-both={both ? "" : undefined}
                    style={vars({
                      "--x": px(b.x),
                      "--y": px(b.y),
                      "--bw": px(b.w),
                      "--bh": px(b.h),
                    })}
                  >
                    {owned[i]
                      .filter((n) => n.place === "join")
                      .map((n) => (
                        <NoteText
                          key={`${n.line.from}-${n.line.to}`}
                          spec={spec}
                          note={n}
                          owner={i}
                          L={L}
                        />
                      ))}
                    {both && <i className={d.tipBack} aria-hidden="true" />}
                    <Box st={st} tags={tags}>
                      {[
                        ...owned[i].filter((n) => n.place === "into"),
                        ...owned[i].filter((n) => n.place === "out"),
                      ].map((n) => (
                        <NoteText
                          key={`${n.line.from}-${n.line.to}`}
                          spec={spec}
                          note={n}
                          owner={i}
                          L={L}
                        />
                      ))}
                    </Box>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
      <Legend spec={spec} />
      {spec.caption && <p className={s.caption}>{spec.caption}</p>}
    </figure>
  );
}

/** A short flow in a plugin's drawing: small boxes joined by one kind of line. */
export function Flow({
  steps,
  join = "flow",
}: {
  steps: { name: string; kind: Kind; as?: string }[];
  join?: Join;
}) {
  return (
    <ol className={d.flow} data-join={join}>
      {steps.map((st) => (
        <li key={st.name}>
          <Chip {...st} />
        </li>
      ))}
    </ol>
  );
}

/** The home card's version, on the blue panel: the same boxes and lines, names only. */
export function DiagramMini({ spec }: { spec: DiagramSpec }) {
  const L = layout(spec);
  const pad = 8;
  const left = L.label - pad;
  return (
    <svg
      viewBox={`${left} ${-pad} ${L.width - left + pad} ${L.height + 2 * pad}`}
      className={d.mini}
      aria-hidden="true"
      focusable="false"
    >
      {spec.lines.map((l) => {
        const r = route(spec, l, L);
        return (
          <g
            key={`${l.from}-${l.to}`}
            className={l.kind === "logged" ? d.logged : d.flow}
          >
            <path d={r.d} />
            {r.heads.map((h) => (
              <path key={h} d={h} className={d.head} />
            ))}
          </g>
        );
      })}
      {spec.steps.map((st, i) => {
        const b = L.boxes[i];
        return (
          <g key={st.name} data-tone={tone(st)}>
            <rect
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              rx={6}
              data-tone={tone(st)}
            />
            <text
              x={b.x + b.w / 2}
              y={b.y + b.h / 2 + 5}
              className={d.miniName}
            >
              {st.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
