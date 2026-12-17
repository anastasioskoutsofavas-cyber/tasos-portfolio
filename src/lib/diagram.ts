/**
 * The diagram language, as data and geometry. No React and no CSS here, so the rules can be tested alone.
 *
 * A wide diagram is a board `tokens.diagram.width` px wide: text above, a band of lines, text below.
 * Top-row markers sit at the top of the band and bottom-row markers at its foot, so every line lives
 * in the band and its length never depends on how the words wrap.
 */
import { tokens } from "@/tokens/tokens";

export type Kind = "person" | "agent" | "check" | "tool" | "made";
export type Join = "auto" | "handoff";
export type Row = "top" | "bottom";
export type Side = "top" | "right" | "bottom" | "left";

export type Step = {
  name: string;
  kind: Kind;
  /** The kind in words, read out and shown when stacked. Defaults to KIND_WORDS. */
  as?: string;
  detail?: string;
  /** Where it happens: tags in mono capitals. */
  tools?: string[];
  /** Mint: only on what it makes, and on two things at most. */
  focal?: boolean;
  /** A circular arrow beside the marker: repeats until it passes. */
  repeats?: boolean;
  col: number;
  row: Row;
};

export type Line = {
  from: number;
  to: number;
  kind: Join;
  /** For an elbow: run across the source's row first (default), or down (or up) its column first. */
  turn?: "across" | "down";
  /** Mono capitals, 14 characters at most, beside the line's vertical part. */
  label?: string;
  tools?: string[];
};

export type DiagramSpec = {
  /** The figure's data-drawing name. */
  name: string;
  title: string;
  cols: number;
  lanes?: { top: string; bottom: string };
  /** A dashed frame around the whole board, with this label. */
  frame?: string;
  steps: Step[];
  lines: Line[];
  caption?: string;
};

export const KIND_WORDS: Record<Kind, string> = {
  person: "Person",
  agent: "Agent",
  check: "Check",
  tool: "Tool",
  made: "Outcome",
};

const D = tokens.diagram;
const HALF = D.marker / 2;
/** Arrow tips stop this far short of the marker they point at. */
const GAP = 2;
const ARROW = { length: 8, half: 4.5 };
const CORNER = 8;
/** The lane-label column, and the frame's padding plus border. */
export const LANE = 96;
export const FRAME = 16;
/** A label sits this far right of the line it names. */
export const LABEL_INSET = HALF + 12;

export type Geometry = { inner: number; lane: number; cw: number; x: (col: number) => number; y: (row: Row) => number };

export function geometry(spec: Pick<DiagramSpec, "cols" | "lanes" | "frame">): Geometry {
  const inner = D.width - (spec.frame ? 2 * FRAME : 0);
  const lane = spec.lanes ? LANE : 0;
  const cw = (inner - lane) / spec.cols;
  return {
    inner,
    lane,
    cw,
    x: (col) => lane + col * cw + HALF,
    y: (row) => (row === "top" ? HALF : D.band - HALF),
  };
}

type Pt = [number, number];
export type Route = { points: Pt[]; d: string; head: string; tip: "up" | "right" | "down" | "left"; labelCol?: number; sides: [Side, Side] };

const sign = (n: number) => (n > 0 ? 1 : n < 0 ? -1 : 0);

/** An orthogonal route from the side of `a`'s marker to 2px short of `b`'s, with rounded corners and an arrowhead path. */
export function route(a: Step, b: Step, g: Geometry, turn: Line["turn"] = "across"): Route {
  const [ax, ay, bx, by] = [g.x(a.col), g.y(a.row), g.x(b.col), g.y(b.row)];
  const dx = sign(bx - ax);
  const dy = sign(by - ay);
  let points: Pt[];
  let labelCol: number | undefined;
  if (dy === 0) {
    points = [[ax + dx * HALF, ay], [bx - dx * (HALF + GAP), by]];
  } else if (dx === 0) {
    points = [[ax, ay + dy * HALF], [bx, by - dy * (HALF + GAP)]];
    labelCol = a.col;
  } else if (turn === "down") {
    points = [[ax, ay + dy * HALF], [ax, by], [bx - dx * (HALF + GAP), by]];
    labelCol = a.col;
  } else {
    points = [[ax + dx * HALF, ay], [bx, ay], [bx, by - dy * (HALF + GAP)]];
    labelCol = b.col;
  }

  const sideOf = (ux: number, uy: number): Side => (ux > 0 ? "right" : ux < 0 ? "left" : uy > 0 ? "bottom" : "top");
  const [p0, p1] = points;
  const [q1, q0] = [points[points.length - 1], points[points.length - 2]];
  const out = [sign(p1[0] - p0[0]), sign(p1[1] - p0[1])] as const;
  const end = [sign(q1[0] - q0[0]), sign(q1[1] - q0[1])] as const;
  const sides: [Side, Side] = [sideOf(...out), sideOf(-end[0], -end[1])];
  const tip = end[0] > 0 ? "right" : end[0] < 0 ? "left" : end[1] > 0 ? "down" : "up";

  // The line stops at the arrowhead's base; the arrowhead is a path, so repeated diagrams share no ids.
  const base: Pt = [q1[0] - end[0] * ARROW.length, q1[1] - end[1] * ARROW.length];
  const drawn: Pt[] = [...points.slice(0, -1), base];
  let d = `M${drawn[0][0]} ${drawn[0][1]}`;
  for (let i = 1; i < drawn.length - 1; i++) {
    const [p, prev, next] = [drawn[i], drawn[i - 1], drawn[i + 1]];
    const r = Math.min(CORNER, Math.hypot(p[0] - prev[0], p[1] - prev[1]) / 2, Math.hypot(next[0] - p[0], next[1] - p[1]) / 2);
    const u = [sign(p[0] - prev[0]), sign(p[1] - prev[1])];
    const v = [sign(next[0] - p[0]), sign(next[1] - p[1])];
    d += ` L${p[0] - u[0] * r} ${p[1] - u[1] * r} Q${p[0]} ${p[1]} ${p[0] + v[0] * r} ${p[1] + v[1] * r}`;
  }
  d += ` L${base[0]} ${base[1]}`;
  const [px, py] = [-end[1] * ARROW.half, end[0] * ARROW.half];
  const head = `M${q1[0]} ${q1[1]} L${base[0] + px} ${base[1] + py} L${base[0] - px} ${base[1] - py} Z`;
  return { points, d, head, tip, labelCol, sides };
}

/** How each step joins the one before it when the diagram stacks: the line between them, or none. */
export function joins(spec: DiagramSpec): (Join | "none" | undefined)[] {
  return spec.steps.map((_, i) => {
    if (i === 0) return undefined;
    return spec.lines.find((l) => l.from === i - 1 && l.to === i)?.kind ?? "none";
  });
}

/** A forward line's label belongs to the step it leads to; it sits in its vertical part's column. */
export function labelOffset(spec: DiagramSpec, line: Line, g: Geometry): number {
  const r = route(spec.steps[line.from], spec.steps[line.to], g, line.turn);
  const owner = spec.steps[line.to];
  return ((r.labelCol ?? owner.col) - owner.col) * g.cw + LABEL_INSET;
}

/** Every rule of the language that data alone can break. An empty list means the diagram keeps them all. */
export function checkRules(spec: DiagramSpec): string[] {
  const problems: string[] = [];
  const g = geometry(spec);
  const { steps } = spec;
  if (steps.length > 9) problems.push("more than nine steps");
  for (const s of steps) if (s.focal && s.kind !== "made") problems.push(`mint on ${s.name}, which is not an outcome`);
  if (steps.filter((s) => s.focal).length > 2) problems.push("mint on more than two things");

  const ends = new Map<string, number>();
  const segments: { line: string; a: Pt; b: Pt }[] = [];
  for (const l of spec.lines) {
    const [a, b] = [steps[l.from], steps[l.to]];
    if (!a || !b || l.from === l.to) {
      problems.push(`a line from ${l.from} to ${l.to} does not join two steps`);
      continue;
    }
    const r = route(a, b, g, l.turn);
    const name = `a line from ${a.name} to ${b.name}`;
    if (!r.points.slice(1).every(([x, y], i) => x === r.points[i][0] || y === r.points[i][1])) problems.push(`${name} is not orthogonal`);
    if (l.label !== undefined && l.label.length > 14) problems.push(`label ${l.label} is over 14 characters`);
    if (l.label !== undefined && r.labelCol === undefined) problems.push(`label ${l.label} is on a line with no vertical part`);
    for (const [s, side] of [[l.from, r.sides[0]], [l.to, r.sides[1]]] as const) {
      const key = `${s}:${side}`;
      ends.set(key, (ends.get(key) ?? 0) + 1);
      if (ends.get(key) === 2) problems.push(`two lines meet the ${side} of ${steps[s].name}`);
    }
    for (let i = 1; i < r.points.length; i++) segments.push({ line: name, a: r.points[i - 1], b: r.points[i] });
    steps.forEach((s, i) => {
      if (i === l.from || i === l.to) return;
      const [cx, cy] = [g.x(s.col), g.y(s.row)];
      for (let k = 1; k < r.points.length; k++) {
        const [p, q] = [r.points[k - 1], r.points[k]];
        const [x0, x1, y0, y1] = [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])];
        if (x1 > cx - HALF && x0 < cx + HALF && y1 > cy - HALF && y0 < cy + HALF) {
          problems.push(`${name} runs behind ${s.name}`);
          return;
        }
      }
    });
  }
  // No two lines run along each other.
  for (let i = 0; i < segments.length; i++) {
    for (let j = i + 1; j < segments.length; j++) {
      const [s, t] = [segments[i], segments[j]];
      if (s.line === t.line) continue;
      const along = (k: 0 | 1) =>
        s.a[k] === s.b[k] && t.a[k] === t.b[k] && s.a[k] === t.a[k] &&
        Math.min(Math.max(s.a[1 - k], s.b[1 - k]), Math.max(t.a[1 - k], t.b[1 - k])) >
          Math.max(Math.min(s.a[1 - k], s.b[1 - k]), Math.min(t.a[1 - k], t.b[1 - k]));
      if (along(0) || along(1)) problems.push(`${s.line} runs along ${t.line}`);
    }
  }
  return problems;
}
