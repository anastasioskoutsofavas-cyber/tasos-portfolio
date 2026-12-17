"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { tokens } from "@/tokens/tokens";
import s from "./hero-window.module.css";

const W = tokens.terminal.window;
const EDGES = ["n", "s", "e", "w", "ne", "nw", "se", "sw"] as const;
type Edge = (typeof EDGES)[number];
type Box = { left: number; top: number };
/** open; folded up to its title bar (yellow); filling the screen (green); closed into the Dock tab (red). */
type Mode = "open" | "folded" | "zoomed" | "closed";

/** Where the window sits in the hero, and the hero's own box. */
function placeOf(el: HTMLElement) {
  const hero = el.offsetParent!.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return {
    left: r.left - hero.left,
    top: r.top - hero.top,
    width: r.width,
    height: r.height,
    hero,
  };
}

const narrow = () =>
  window.matchMedia(`(max-width: ${tokens.terminal.wideFrom - 1}px)`).matches;

/**
 * The hero's own Terminal window, over the portrait: the hero stays put, and this window drags by its title bar
 * and resizes from any edge or corner, as a real one does. Sizes snap to whole character cells and the title shows
 * columns × rows. It is the page's opposite (the tokens' `flip` class): dark on the light page, white on the dark
 * one. On phones it is docked at the bottom of the hero and stays there.
 *
 * Its three lights work as a Mac's do: green fills the screen (green again, or Esc, puts it back), yellow folds it
 * up to its title bar where it stands, and red closes it into a tab at the bottom of the screen that opens it again.
 */
export function HeroWindow({ children }: { children: ReactNode }) {
  const win = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const cell = useRef<HTMLSpanElement>(null);
  const dock = useRef<HTMLButtonElement>(null);
  // `size` is the window's own size, set by resizing; `shown` is what the title says, measured as drawn.
  const [size, setSize] = useState<{ cols: number; rows: number }>({
    cols: W.cols,
    rows: W.rows,
  });
  const [shown, setShown] = useState<{ cols: number; rows: number }>({
    cols: W.cols,
    rows: W.rows,
  });
  const [box, setBox] = useState<Box | null>(null);
  const [moving, setMoving] = useState(false);
  const [mode, setMode] = useState<Mode>("open");
  const modeRef = useRef<Mode>("open");
  const [moved, setMoved] = useState(false);

  // Moves keyboard focus with the window: into its field when it opens or fills the screen, to the tab when it closes.
  function go(next: Mode) {
    modeRef.current = next;
    setMode(next);
    setMoved(true);
  }

  useEffect(() => {
    if (!moved) return;
    if (mode === "closed") dock.current?.focus();
    else if (mode !== "folded") win.current?.querySelector("textarea")?.focus();
  }, [mode, moved]);

  // Full screen: the page behind keeps still, and Esc puts the window back.
  useEffect(() => {
    if (mode !== "zoomed") return;
    const html = document.documentElement;
    const was = html.style.overflow;
    html.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && go("open");
    document.addEventListener("keydown", esc);
    return () => {
      html.style.overflow = was;
      document.removeEventListener("keydown", esc);
    };
  }, [mode]);

  // Folding and unfolding animate for as long as the fold takes; nothing else does.
  const [anim, setAnim] = useState(false);
  const animTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function animate() {
    setAnim(true);
    clearTimeout(animTimer.current);
    animTimer.current = setTimeout(() => setAnim(false), W.fold + 50);
  }

  function fold() {
    animate();
    if (mode === "folded") return go("open");
    // The title bar stays where it is, and the window rolls up under it.
    if (!box && !narrow()) {
      const n = here();
      setBox({ left: n.left, top: n.top });
    }
    go("folded");
  }

  const cellWidth = () =>
    (cell.current?.getBoundingClientRect().width ?? 70) / 10;
  const here = () => placeOf(win.current!);

  // The title tells the truth: columns × rows as drawn, on any screen, after any resize.
  useEffect(() => {
    const el = win.current;
    const b = body.current;
    if (!el || !b) return;
    const measure = () => {
      // Folded or closed, the title keeps the size the window had.
      if (
        modeRef.current === "folded" ||
        modeRef.current === "closed" ||
        b.clientHeight < W.line
      )
        return;
      const cw = (cell.current?.getBoundingClientRect().width ?? 70) / 10;
      const cols = Math.round((b.clientWidth - 2 * W.padX) / cw);
      const rows = Math.round((b.clientHeight - 2 * W.padY) / W.line);
      setShown((p) =>
        p.cols === cols && p.rows === rows ? p : { cols, rows },
      );
    };
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    // A browser resize that leaves the window outside the hero puts it back where it starts.
    const fit = () => {
      if (!win.current) return;
      const n = placeOf(win.current);
      if (
        n.left < 0 ||
        n.top < 0 ||
        n.left + n.width > n.hero.width ||
        n.top + n.height > n.hero.height
      )
        setBox(null);
    };
    window.addEventListener("resize", fit);
    // A new answer keeps the prompt in view, as Terminal scrolls; the suggestions typing in the field do not move it.
    const mo = new MutationObserver((list) => {
      const inLog = list.some((m) =>
        (m.target instanceof Element
          ? m.target
          : m.target.parentElement
        )?.closest('[role="log"]'),
      );
      if (inLog) b.scrollTop = b.scrollHeight;
    });
    mo.observe(b, { childList: true, subtree: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  function drag(e: PointerEvent<HTMLDivElement>) {
    if (
      narrow() ||
      e.button !== 0 ||
      mode === "zoomed" ||
      (e.target as Element).closest("button")
    )
      return;
    const start = here();
    const [dx, dy] = [
      e.clientX - start.hero.left - start.left,
      e.clientY - start.hero.top - start.top,
    ];
    const bar = e.currentTarget;
    bar.setPointerCapture(e.pointerId);
    setMoving(true);
    const move = (ev: globalThis.PointerEvent) => {
      const left = Math.min(
        Math.max(ev.clientX - start.hero.left - dx, 0),
        start.hero.width - start.width,
      );
      const top = Math.min(
        Math.max(ev.clientY - start.hero.top - dy, 0),
        start.hero.height - start.height,
      );
      setBox({ left, top });
    };
    const up = () => {
      setMoving(false);
      bar.removeEventListener("pointermove", move);
      bar.removeEventListener("pointerup", up);
    };
    bar.addEventListener("pointermove", move);
    bar.addEventListener("pointerup", up);
  }

  function resize(edge: Edge, e: PointerEvent<HTMLSpanElement>) {
    if (narrow() || e.button !== 0 || mode !== "open") return;
    e.preventDefault();
    const start = here();
    const cw = cellWidth();
    const b = body.current!.getBoundingClientRect();
    const chrome = start.height - b.height;
    const grip = e.currentTarget;
    grip.setPointerCapture(e.pointerId);
    const [x0, y0] = [e.clientX, e.clientY];
    const move = (ev: globalThis.PointerEvent) => {
      const [dx, dy] = [ev.clientX - x0, ev.clientY - y0];
      const wantW =
        b.width + (edge.includes("e") ? dx : edge.includes("w") ? -dx : 0);
      const wantH =
        b.height + (edge.includes("s") ? dy : edge.includes("n") ? -dy : 0);
      const maxCols = Math.floor((start.hero.width - 2 * W.padX) / cw);
      const maxRows = Math.floor(
        (start.hero.height - chrome - 2 * W.padY) / W.line,
      );
      const cols = Math.max(
        W.min.cols,
        Math.min(maxCols, Math.round((wantW - 2 * W.padX) / cw)),
      );
      const rows = Math.max(
        W.min.rows,
        Math.min(maxRows, Math.round((wantH - 2 * W.padY) / W.line)),
      );
      const width = cols * cw + 2 * W.padX;
      const height = rows * W.line + 2 * W.padY + chrome;
      let left = edge.includes("w")
        ? start.left + start.width - width
        : start.left;
      let top = edge.includes("n")
        ? start.top + start.height - height
        : start.top;
      left = Math.min(Math.max(left, 0), start.hero.width - width);
      top = Math.min(Math.max(top, 0), start.hero.height - height);
      setSize({ cols, rows });
      setBox({ left, top });
    };
    const up = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
  }

  const style = {
    "--cols": size.cols,
    "--rows": size.rows,
    ...(box && mode !== "zoomed"
      ? { left: `${box.left}px`, top: `${box.top}px`, bottom: "auto" }
      : {}),
  } as CSSProperties;

  return (
    <>
      <div
        ref={win}
        className={`${s.window} flip`}
        style={style}
        data-window=""
        data-mode={mode}
      data-anim={anim ? "" : undefined}
        data-moving={moving ? "" : undefined}
        hidden={mode === "closed"}
      >
        <div
          className={s.bar}
          onPointerDown={drag}
          onDoubleClick={(e) =>
            !(e.target as Element).closest("button") &&
            go(mode === "zoomed" ? "open" : "zoomed")
          }
          data-bar=""
        >
          <span className={s.lights}>
            <button
              type="button"
              className={s.light}
              data-light="close"
              aria-label="Close"
              onClick={() => go("closed")}
            />
            <button
              type="button"
              className={s.light}
              data-light="minimise"
              aria-label={mode === "folded" ? "Unfold" : "Minimise"}
              onClick={fold}
            />
            <button
              type="button"
              className={s.light}
              data-light="zoom"
              aria-label={
                mode === "zoomed" ? "Exit full screen" : "Full screen"
              }
              onClick={() => go(mode === "zoomed" ? "open" : "zoomed")}
            />
          </span>
          <span className={s.title} aria-hidden="true" data-title="">
            <span className={s.folder} />
            {W.title} — {shown.cols}×{shown.rows}
          </span>
        </div>
        <div ref={body} className={s.body} data-body="">
          {children}
        </div>
        {EDGES.map((edge) => (
          <span
            key={edge}
            className={s.grip}
            data-grip={edge}
            aria-hidden="true"
            onPointerDown={(e) => resize(edge, e)}
          />
        ))}
        <span ref={cell} className={s.cell} aria-hidden="true">
          0000000000
        </span>
      </div>
      {mode === "closed" && (
        <button
          ref={dock}
          type="button"
          className={`${s.dock} flip`}
          aria-label={`Open the terminal: ${W.title}`}
          onClick={() => go("open")}
        >
          <svg className={s.app} viewBox="0 0 32 32" aria-hidden="true">
            <rect x="1" y="1" width="30" height="30" rx="7" fill="#1e1e1e" />
            <rect
              x="1.5"
              y="1.5"
              width="29"
              height="29"
              rx="6.5"
              fill="none"
              stroke="#fff"
              strokeOpacity="0.18"
            />
            <path
              d="M8 10.5 13.5 16 8 21.5"
              fill="none"
              stroke="#8e90ff"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="17" y="10" width="7" height="12" rx="1" fill="#f2f2f2" />
          </svg>
          <span className={s.dockTitle} aria-hidden="true">
            {W.title}
          </span>
        </button>
      )}
    </>
  );
}
