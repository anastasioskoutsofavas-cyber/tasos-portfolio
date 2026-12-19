/**
 * What the visit keeps in the browser's storage, read back with care: the Terminal window's state and its
 * conversation. The browser hands back whatever is under the key: this site's own entry, one from an earlier version
 * (a tab left open across an upload keeps it), or one changed by hand or by an extension. Taken on trust, a single
 * field of the wrong kind broke the whole page, so each is read only as far as it can be, and nothing else gets
 * through.
 */
import type { Link } from "@/content/knowledge";
import { tokens } from "@/tokens/tokens";

/** open; folded up to its title bar (yellow); filling the screen (green); closed into the Dock tab (red). */
export const MODES = ["open", "folded", "zoomed", "closed"] as const;
export type Mode = (typeof MODES)[number];
export type Box = { left: number; top: number };
export type Size = { cols: number; rows: number };
export type SavedWindow = { mode: Mode; box: Box | null; size: Size };

/** A turn of the conversation as it is kept: what it asked and answered, and how it showed. */
export type SavedTurn = {
  id: number;
  question: string;
  answer: string;
  links?: Link[];
  handover?: true;
  write?: true;
  sent?: true;
  days?: true;
  page?: string;
};

const MIN = tokens.terminal.window.min;
const FLAGS = ["handover", "write", "sent", "days"] as const;

const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
/** A whole number of cells, at least the window's least. */
const cells = (v: unknown, least: number): v is number => Number.isInteger(v) && (v as number) >= least;

function parse(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * The window as the visit kept it, or none where nothing was kept or any part of it can't be read: the window then
 * opens as on a fresh visit.
 */
export function readWindow(raw: string | null): SavedWindow | null {
  const w = parse(raw);
  if (!record(w)) return null;
  const mode = MODES.find((m) => m === w.mode);
  const size =
    record(w.size) && cells(w.size.cols, MIN.cols) && cells(w.size.rows, MIN.rows)
      ? { cols: w.size.cols, rows: w.size.rows }
      : null;
  const box =
    w.box === null
      ? null
      : record(w.box) && finite(w.box.left) && finite(w.box.top)
        ? { left: w.box.left, top: w.box.top }
        : undefined;
  return mode && size && box !== undefined ? { mode, box, size } : null;
}

/**
 * The conversation as the visit kept it: each turn that can be read whole, with the links of it that can, and none
 * that can't. Two turns never share an id, as the page tells them apart by it. What a visitor answered for a message
 * is never kept, and never brought back.
 */
export function readTurns(raw: string | null): SavedTurn[] {
  const list = parse(raw);
  if (!Array.isArray(list)) return [];
  const seen = new Set<number>();
  const turns: SavedTurn[] = [];
  for (const t of list) {
    if (!record(t) || !finite(t.id) || seen.has(t.id)) continue;
    if (typeof t.question !== "string" || typeof t.answer !== "string") continue;
    seen.add(t.id);
    const turn: SavedTurn = { id: t.id, question: t.question, answer: t.answer };
    if (Array.isArray(t.links))
      turn.links = t.links
        .filter((l): l is Link => record(l) && typeof l.label === "string" && typeof l.href === "string")
        .map((l) => ({ label: l.label, href: l.href }));
    for (const f of FLAGS) if (t[f] === true) turn[f] = true;
    if (typeof t.page === "string") turn.page = t.page;
    turns.push(turn);
  }
  return turns;
}
