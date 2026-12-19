"use client";

import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { readWindow, type Box, type Mode, type SavedWindow } from "@/lib/visit-state";
import { crumbs, londonTime, nextWelcome, WELCOME } from "@/lib/window-title";
import { degrees, londonWeather, type Reading, skyIcon, WEATHER_EVERY } from "@/lib/weather";
import { Sky } from "./Sky";
import { TerminalSwitch } from "./TerminalSwitch";
import { tokens } from "@/tokens/tokens";
import s from "./hero-window.module.css";

const W = tokens.terminal.window;
const T = W.title;
const EDGES = ["n", "s", "e", "w", "ne", "nw", "se", "sw"] as const;
type Edge = (typeof EDGES)[number];

/**
 * The window's place, size and state carry from page to page, and through a reload, for the visit: read back only as
 * far as they can be (src/lib/visit-state.ts).
 */
const KEY = "terminal:window";

/**
 * Where a window may sit: the screen under the site's title bar (scrollbars aside), kept clear of it by as far as the
 * window's resize grips reach past its top edge. Right up against it, the top grip lay over the foot of the bar's
 * links, and a click there resized the window instead of following the link (the owner's unresponsive Work).
 */
function desk() {
  const nav = document.querySelector("[data-navbar]")?.getBoundingClientRect();
  const win = document.querySelector("[data-window]");
  const reach = win ? parseFloat(getComputedStyle(win).getPropertyValue("--grip-reach")) || 0 : 0;
  const top = nav ? Math.max(0, nav.bottom + reach) : 0;
  const html = document.documentElement;
  return {
    left: 0,
    top,
    width: html.clientWidth,
    height: html.clientHeight - top,
  };
}

/** Where the window sits on the screen, and the desk it may move on. */
function placeOf(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return {
    left: r.left,
    top: r.top,
    width: r.width,
    height: r.height,
    hero: desk(),
  };
}

/** A place moved the least it takes to keep the whole window on the desk; null when it can't fit. */
function onDesk(box: Box, width: number, height: number): Box | null {
  const d = desk();
  if (width > d.width || height > d.height - 0.5) return null;
  return {
    left: Math.min(Math.max(box.left, d.left), d.left + d.width - width),
    top: Math.min(Math.max(box.top, d.top), d.top + d.height - height),
  };
}

const narrow = () =>
  window.matchMedia(`(max-width: ${tokens.terminal.wideFrom - 1}px)`).matches;

/** Calls `change` as each minute turns over, until unsubscribed. */
function everyMinute(change: () => void) {
  let timer = 0;
  const next = () => {
    timer = window.setTimeout(
      () => {
        change();
        next();
      },
      60_000 - (Date.now() % 60_000) + 20,
    );
  };
  next();
  return () => window.clearTimeout(timer);
}

/** London's time for the title, to the minute; null in the static page, until the browser has the real time. */
const useLondonTime = () =>
  useSyncExternalStore(
    everyMinute,
    () => londonTime(new Date()),
    () => null,
  );

/** The visit's storage, or none where the browser refuses it. */
function visitStore(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * This load's welcome for the home page's title (nextWelcome): picked once a load, when the home page first wants it,
 * so a load of any other page leaves the visit's turn where it was. Null in the static page, and wherever unwanted.
 */
let welcomed: string | undefined;
const useWelcome = (wanted: boolean) =>
  useSyncExternalStore(
    () => () => {},
    () => (wanted ? (welcomed ??= nextWelcome(visitStore())) : null),
    () => null,
  );

/** London's weather for the title: read once the page is up, and again as often as the handler refreshes it. Null
 * until then, and off the live site, where there is no handler; a failed read keeps the last one. */
function useWeather() {
  const [weather, setWeather] = useState<Reading | null>(null);
  useEffect(() => {
    let on = true;
    const read = () => void londonWeather().then((w) => on && w && setWeather(w));
    read();
    const every = setInterval(read, WEATHER_EVERY);
    return () => {
      on = false;
      clearInterval(every);
    };
  }, []);
  return weather;
}

/**
 * The site's Terminal window, on every page: it floats over the page, fixed to the screen, and drags by its title
 * bar anywhere under the site's title bar, and resizes from any edge or corner, as a real one does. Sizes snap to
 * whole character cells. Its title is a breadcrumb: the name, the page or project you are on, and London's time.
 * It is the page's opposite (the tokens' `flip` class): dark on the light page, white on the dark one.
 *
 * It lives in the root layout, so going to another page keeps it as it is: its place, size, state and conversation.
 * A reload keeps them too, for the visit. Opened first on the home page it sits at the hero's bottom left; on any
 * other page, at the bottom right, clear of the page's text, or on phones in its tab.
 *
 * Its three lights work as a Mac's do: green fills the screen (green again, or Esc, puts it back), yellow folds it
 * up to its title bar where it stands, and red closes it into a tab at the bottom of the screen that opens it again.
 */
export function HeroWindow({
  home,
  children,
}: {
  home: boolean;
  children: ReactNode;
}) {
  const win = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const cell = useRef<HTMLSpanElement>(null);
  const dock = useRef<HTMLButtonElement>(null);
  // The window's own size, set by resizing.
  const [size, setSize] = useState<{ cols: number; rows: number }>({
    cols: W.cols,
    rows: W.rows,
  });
  const time = useLondonTime();
  const [box, setBox] = useState<Box | null>(null);
  const [moving, setMoving] = useState(false);
  const [mode, setMode] = useState<Mode>("open");
  const modeRef = useRef<Mode>("open");
  const [moved, setMoved] = useState(false);
  // The corner it starts in is the first page's, and stays: moving to another page never makes it jump.
  const [corner] = useState<"left" | "right">(home ? "left" : "right");
  // Until it has read the visit's saved state, a phone shows an inner page's window as its tab, by CSS alone.
  const [fresh, setFresh] = useState(true);
  const [restored, setRestored] = useState(false);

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

  // The visit's saved state, read once it's mounted (reading it while rendering would differ from the server's page).
  useEffect(() => {
    let saved: SavedWindow | null = null;
    try {
      saved = readWindow(sessionStorage.getItem(KEY));
    } catch {
      // Storage blocked: the window opens as on a fresh visit.
      saved = null;
    }
    let next: Mode = modeRef.current;
    if (saved) {
      next = saved.mode;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring the visit's window after hydration
      setSize(saved.size);
      setBox(saved.box);
    } else if (corner === "right" && narrow()) {
      next = "closed";
    }
    modeRef.current = next;
    setMode(next);
    setFresh(false);
    setRestored(true);
  }, [corner]);

  useEffect(() => {
    if (!restored) return;
    const saved: SavedWindow = { mode, box, size };
    try {
      sessionStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      // Storage full or blocked: the window keeps its state from page to page, but not through a reload.
    }
  }, [restored, mode, box, size]);

  // A saved place from a bigger screen is brought back onto this one.
  useEffect(() => {
    if (!box || !win.current) return;
    const r = win.current.getBoundingClientRect();
    const fitted = onDesk(box, r.width, r.height);
    if (!fitted || fitted.left !== box.left || fitted.top !== box.top)
      setBox(fitted);
  }, [box]);

  // Another page keeps the window as it is, full screen included (the owner: every mode carries from page to
  // page); its title names the new page.
  const path = usePathname();
  const trail = crumbs(path);
  const welcome = useWelcome(trail.length === 0);
  const weather = useWeather();
  const sky = weather && skyIcon(weather);
  // Where you are, after the name; at home, this load's welcome (unseen in the static page, until the browser picks it).
  const place = trail.length ? trail.join(" — ") : welcome;

  // Full screen: the page behind keeps still, and Esc puts the window back.
  useEffect(() => {
    if (mode !== "zoomed") return;
    const html = document.documentElement;
    const was = html.style.overflow;
    html.style.overflow = "hidden";
    // Unless the terminal took Esc itself, to go back a question (CommandLine).
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && go("open");
    document.addEventListener("keydown", esc);
    return () => {
      html.style.overflow = was;
      document.removeEventListener("keydown", esc);
    };
  }, [mode]);

  // The window sits above everything, so the page keeps room at its end for it: while it rests in the lower half of
  // the screen, the footer ends with as much room as the window covers (--window-room), and its links can scroll
  // clear of it. Held still while the window is dragged, so the page doesn't change length under the pointer.
  useEffect(() => {
    const w = win.current;
    if (!w || moving) return;
    const root = document.documentElement;
    const room = () => {
      const r = w.getBoundingClientRect();
      if (!w.hidden && mode !== "zoomed" && r.top > innerHeight / 2)
        root.style.setProperty("--window-room", `${Math.ceil(innerHeight - r.top)}px`);
      else root.style.removeProperty("--window-room");
    };
    room();
    const ro = new ResizeObserver(room);
    ro.observe(w);
    window.addEventListener("resize", room);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", room);
    };
  }, [mode, box, moving]);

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

  useEffect(() => {
    const b = body.current;
    if (!b) return;
    // A smaller browser window moves the window back onto the screen, or to where it starts if it can't fit.
    const fit = () => {
      if (!win.current) return;
      const r = win.current.getBoundingClientRect();
      setBox((b) => (b ? onDesk(b, r.width, r.height) : b));
    };
    window.addEventListener("resize", fit);
    // A new answer keeps the prompt in view, as Terminal scrolls; the suggestions typing in the field do not move it. A
    // page printed here that is taller than the window shows from its first line instead, as a page opens at its top.
    const mo = new MutationObserver((list) => {
      const inLog = list.some((m) =>
        (m.target instanceof Element
          ? m.target
          : m.target.parentElement
        )?.closest('[role="log"]'),
      );
      if (!inLog) return;
      const last = b.querySelector('[role="log"]')?.lastElementChild;
      if (last instanceof HTMLElement && last.querySelector("[data-printout]") && last.offsetHeight > b.clientHeight) {
        const pad = parseFloat(getComputedStyle(b).paddingTop) || 0;
        b.scrollTop = last.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - pad;
      } else b.scrollTop = b.scrollHeight;
    });
    mo.observe(b, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  function drag(e: PointerEvent<HTMLDivElement>) {
    if (
      e.button !== 0 ||
      mode === "zoomed" ||
      (e.target as Element).closest("button")
    )
      return;
    const start = here();
    const d = start.hero;
    const [dx, dy] = [e.clientX - start.left, e.clientY - start.top];
    const bar = e.currentTarget;
    bar.setPointerCapture(e.pointerId);
    setMoving(true);
    // On a phone the window is as wide as the screen allows, so it moves only up and down.
    const upright = narrow();
    const move = (ev: globalThis.PointerEvent) => {
      const left = upright
        ? start.left
        : Math.min(
            Math.max(ev.clientX - dx, d.left),
            d.left + d.width - start.width,
          );
      const top = Math.min(
        Math.max(ev.clientY - dy, d.top),
        d.top + d.height - start.height,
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
      const d = start.hero;
      left = Math.min(Math.max(left, d.left), d.left + d.width - width);
      top = Math.min(Math.max(top, d.top), d.top + d.height - height);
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
      ? {
          left: `${box.left}px`,
          top: `${box.top}px`,
          right: "auto",
          bottom: "auto",
        }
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
        data-corner={corner}
        data-start={fresh && corner === "right" ? "tab" : undefined}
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
          <TerminalSwitch className={s.circle} />
          <span className={s.title} aria-hidden="true" data-title="">
            <span className={s.folder} />
            <span className={s.crumbs}>
              {`${T.name} — `}
              <span className={place === null ? s.unset : undefined}>{place ?? WELCOME[0]}</span>
            </span>
            <span className={s.clock}>
              {` — ${T.city} `}
              {/* The static page holds the clock's place, so the title doesn't shift when the time comes in. */}
              <span className={time ? undefined : s.unset}>
                {time ?? "00:00"}
              </span>
              {weather && (
                <>
                  {" "}
                  <span className={s.sky} data-sky="">
                    {sky && <Sky icon={sky} />}
                    {degrees(weather.t)}
                  </span>
                </>
              )}
            </span>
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
      {(mode === "closed" || (fresh && corner === "right")) && (
        <button
          ref={dock}
          type="button"
          className={`${s.dock} flip`}
          data-start={mode === "closed" ? undefined : "tab"}
          aria-label={`Open the terminal: ${T.name} — ${place ?? WELCOME[0]}`}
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
              stroke={tokens.dark.action}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="17" y="10" width="7" height="12" rx="1" fill="#f2f2f2" />
          </svg>
          <span className={s.dockTitle} aria-hidden="true">
            {T.name} — {place ?? WELCOME[0]}
          </span>
        </button>
      )}
    </>
  );
}
