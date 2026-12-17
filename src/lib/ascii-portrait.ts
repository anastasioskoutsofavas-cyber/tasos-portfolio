/*
 * The hero's word-portrait engine: a TypeScript port of the brief's reference (ascii-portrait.js v2).
 * A portrait of Tasos drawn in words from his LinkedIn profile. Letter strength comes from the photo, letter
 * colour from the word's category. Motion: an intro decode, quiet glitches, a diagonal scan, and Reveal under
 * the cursor, the word it is on turned the action colour (letters only, no block). Under prefers-reduced-motion: one still frame.
 * Colours are read from CSS custom properties on the canvas (--ink --ink-3 --blue --green --action --paper), set
 * from the site's tokens in hero.module.css. Canvas 2D, a pre-drawn glyph atlas, DPR capped at 2, and it draws
 * only while on screen and the tab is visible. No dependencies.
 */
import type { PortraitCategory } from "@/content/portrait";
import { tokens } from "@/tokens/tokens";

export const SEP = " · ";
const SCRAMBLE = "01#*+=-:/<>{}[]%$&ABCDEFGHKMNOPRSTUVXZ";
const D36 = "0123456789abcdefghijklmnopqrstuvwxyz";
const CELL_ASPECT = 0.62; // glyph width / line height
export const CUT = 0.03; // the identity standard (v3): faint "ghost" letters stay, as in the approved avatar
// The brand typeface of the word-ASCII identity and the site's font, self-hosted in 400, 700 and 800 (globals.css).
export const FONT = tokens.font.mono;
// Weight ladder (the identity's "light"): Regular, Bold above 0.35, ExtraBold above 0.55, and ExtraBold with a
// hairline stroke of 0.035 × the font size above 0.75.
export const WEIGHT = ["400 ", "700 ", "800 ", "800 "];
export const STROKE = [0, 0, 0, 0.035];
/** Which step of the weight ladder a letter of strength s is drawn in. */
export const weightStep = (s: number) => (s > 0.75 ? 3 : s > 0.55 ? 2 : s > 0.35 ? 1 : 0);
// Colour sets in the atlas: 0 ink, 1 separator grey, 2 blue, 3 blue mixed with ink, 4 green, 5 green mixed with ink.
const CAT: Record<PortraitCategory, number> = { statement: 0, name: 0, role: 0, skill: 2, client: 4 };

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export type Stream = { text: string; set: number[]; inst: number[]; nWords: number };

/** The words in reading order, each followed by the separator, with each letter's colour set and word index. */
export function buildStream(words: [string, PortraitCategory][]): Stream {
  let text = "";
  const set: number[] = [];
  const inst: number[] = [];
  words.forEach(([w, cat], i) => {
    for (const ch of w) {
      text += ch;
      set.push(CAT[cat] ?? 0);
      inst.push(i);
    }
    for (const ch of SEP) {
      text += ch;
      set.push(1);
      inst.push(-1);
    }
  });
  return { text, set, inst, nWords: words.length };
}

/** The grid's cells that hold a letter, with their strength from 0 to 1. */
export function parseGrid(grid: string) {
  const lines = grid.trim().split("\n");
  const cells: { r: number; c: number; b: number }[] = [];
  lines.forEach((line, r) => {
    for (let c = 0; c < line.length; c++) {
      const v = line.charAt(c);
      if (v !== ".") cells.push({ r, c, b: D36.indexOf(v) / 35 });
    }
  });
  return { rows: lines.length, cols: lines[0].length, cells };
}

/** Colour lives in the mid-tones; the darkest letters stay ink so the face holds. */
export function colourSet(b: number, set: number): number {
  if (set !== 2 && set !== 4) return set;
  const weight = 1 - clamp01((b - 0.45) / 0.35);
  return weight > 0.66 ? set : weight > 0.2 ? set + 1 : 0;
}

/** Mixes two six-digit hex colours; t is the share of b. */
function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  let o = 0;
  for (let s = 16; s >= 0; s -= 8) {
    const x = (pa >> s) & 255;
    const y = (pb >> s) & 255;
    o |= Math.round(x + (y - x) * t) << s;
  }
  return "#" + ("00000" + o.toString(16)).slice(-6);
}

export type Portrait = { destroy: () => void };

export function createAsciiPortrait(
  canvas: HTMLCanvasElement,
  opts: {
    grid: string;
    words: [string, PortraitCategory][];
    onFirstDraw?: () => void;
    /** How strong the portrait is at rest, 0 to 1; it comes up to full strength under the pointer. */
    light?: number;
    /** What listens for the pointer, when the canvas sits behind other content. */
    pointerTarget?: HTMLElement;
  },
): Portrait {
  const light = opts.light ?? 1;
  const target = opts.pointerTarget ?? canvas;
  const ctx = canvas.getContext("2d")!;
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const S = buildStream(opts.words);
  const g = parseGrid(opts.grid);
  const R = g.rows;
  const C = g.cols;

  // One entry per drawn letter: the stream fills the non-empty cells in reading order and loops; spaces draw nothing.
  const list: { r: number; c: number; b: number; ch: string; set: number; w: number }[] = [];
  g.cells.forEach((cell, k) => {
    const p = k % S.text.length;
    const loop = Math.floor(k / S.text.length);
    const ch = S.text[p];
    if (ch === " ") return;
    list.push({ ...cell, ch, set: S.set[p], w: S.inst[p] < 0 ? -1 : loop * S.nWords + S.inst[p] });
  });
  const N = list.length;
  const base = new Float32Array(N);
  const cur = new Float32Array(N);
  const glyph = new Uint16Array(N);
  const setIx = new Uint8Array(N);
  const word = new Int32Array(N);
  const over = new Int16Array(N).fill(-1);
  const overUntil = new Float64Array(N);
  const nextFlip = new Float64Array(N);
  const delay = new Float32Array(N);
  const col = new Uint16Array(N);
  const row = new Uint16Array(N);
  const lift = new Float32Array(N); // eased 0..1: how far the pointer brings a letter up to full strength
  const glyphs = [...new Set([...S.text.replace(/ /g, ""), ...SCRAMBLE])];
  const gIndex: Record<string, number> = {};
  glyphs.forEach((ch, j) => (gIndex[ch] = j));
  list.forEach((q, i) => {
    base[i] = q.b;
    glyph[i] = gIndex[q.ch];
    col[i] = q.c;
    row[i] = q.r;
    word[i] = q.w;
    setIx[i] = colourSet(q.b, q.set);
    delay[i] = (q.r / R) * 750 + Math.random() * 260;
  });

  let atlas: HTMLCanvasElement;
  let aw = 0;
  let ah = 0;
  let dpr = 1;
  let cw = 0;
  let chh = 0;
  let W = 0;
  const colors: Record<string, string> = {};
  let pointer: { x: number; y: number } | null = null;
  let hot = -1;
  let visible = true;
  let raf = 0;
  let t0 = 0;
  let lastDraw = 0;
  let introUntil = 0;
  let nextGlitch = 0;
  let drawn = false;

  const motionOn = () => !mq.matches;
  const rest = (b: number) => (b >= CUT ? b : 0);

  function buildAtlas() {
    const cs = getComputedStyle(canvas);
    for (const k of ["--ink", "--ink-3", "--blue", "--green", "--action", "--paper"]) colors[k] = cs.getPropertyValue(k).trim();
    const ink = colors["--ink"];
    // Set 6 is the highlighted word's: its letters in the action colour, as the site highlights everything.
    const sets = [ink, colors["--ink-3"], colors["--blue"], mix(ink, colors["--blue"], 0.5), colors["--green"], mix(ink, colors["--green"], 0.5), colors["--action"]];
    const fs = chh * dpr;
    const gw = Math.ceil(cw * dpr);
    const gh = Math.ceil(chh * dpr);
    atlas = document.createElement("canvas");
    aw = gw;
    ah = gh;
    atlas.width = gw * glyphs.length;
    atlas.height = gh * 4 * sets.length;
    const a = atlas.getContext("2d")!;
    a.textAlign = "center";
    a.textBaseline = "middle";
    a.lineJoin = "round";
    sets.forEach((colour, si) => {
      a.fillStyle = colour;
      a.strokeStyle = colour;
      for (let v = 0; v < 4; v++) {
        a.font = WEIGHT[v] + fs + "px " + FONT;
        if (STROKE[v] > 0) a.lineWidth = fs * STROKE[v];
        glyphs.forEach((ch, j) => {
          const x = j * gw + gw / 2;
          const y = (si * 4 + v) * gh + gh / 2 + fs * 0.04;
          a.fillText(ch, x, y);
          if (STROKE[v] > 0) a.strokeText(ch, x, y);
        });
      }
    });
  }

  function resize() {
    W = canvas.getBoundingClientRect().width || canvas.width;
    cw = W / C;
    chh = cw / CELL_ASPECT;
    canvas.style.height = chh * R + "px";
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(chh * R * dpr);
    buildAtlas();
    draw(performance.now());
  }

  function findHot() {
    hot = -1;
    if (!pointer) return;
    let best = 1e9;
    for (let i = 0; i < N; i++) {
      if (word[i] < 0 || base[i] < 0.06) continue;
      const dx = col[i] * cw + cw / 2 - pointer.x;
      const dy = row[i] * chh + chh / 2 - pointer.y;
      const d = dx * dx + dy * dy;
      if (d < best) {
        best = d;
        hot = word[i];
      }
    }
    if (best > chh * 1.5 * (chh * 1.5)) hot = -1;
  }

  function draw(now: number) {
    const motion = motionOn();
    const introT = now - t0;
    const intro = motion && now < introUntil;
    const pr = motion ? pointer : null;
    const Rr = Math.max(70, W * 0.17);
    const R2 = Rr * Rr;

    if (motion && !intro && now > nextGlitch) {
      for (let k = 0; k < 4; k++) {
        const q = (Math.random() * N) | 0;
        if (base[q] >= CUT) {
          over[q] = 0;
          overUntil[q] = now + 180 + Math.random() * 320;
        }
      }
      nextGlitch = now + 110;
    }
    const sweep = motion ? ((now % 7000) / 7000) * 1.7 - 0.35 : -9;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = colors["--paper"];
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < N; i++) {
      const b = base[i];
      const x = col[i] * cw;
      const y = row[i] * chh;
      let tgt = rest(b);
      if (motion) {
        const u = (col[i] / C + row[i] / R) / 2;
        const du = (u - sweep) / 0.06;
        const boost = Math.exp(-du * du);
        if (boost > 0.01) tgt = Math.max(tgt, b + boost * (0.12 + 0.3 * b));
      }
      let near = 0;
      if (pr) {
        const dx = x + cw / 2 - pr.x;
        const dy = y + chh / 2 - pr.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const f = 1 - smooth(0, Rr, Math.sqrt(d2));
          near = f;
          // Reveal: hidden fine letters come back at their true shade and the darks get bolder.
          tgt = Math.max(tgt, Math.min(1, b * (1 + 0.9 * f) + (b > 0.02 ? 0.05 * f : 0)));
        }
        if (word[i] === hot && hot >= 0) tgt = Math.max(tgt, 0.9);
      }
      if (intro) {
        const di = delay[i];
        if (introT < di) {
          tgt = 0;
          cur[i] = 0;
        } else if (introT < di + 340) {
          over[i] = 0;
          overUntil[i] = t0 + di + 340;
        }
      }
      const c0 = cur[i];
      cur[i] = motion ? c0 + (tgt - c0) * (tgt > c0 ? 0.28 : 0.075) : tgt;
      lift[i] = motion ? lift[i] + (near - lift[i]) * (near > lift[i] ? 0.28 : 0.075) : 0;

      let gi = glyph[i];
      if (over[i] >= 0) {
        if (now >= overUntil[i]) over[i] = -1;
        else {
          if (now >= nextFlip[i]) {
            over[i] = gIndex[SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0]];
            nextFlip[i] = now + 55;
          }
          gi = over[i];
        }
      }
      const s = cur[i];
      if (s < 0.03) continue;
      const v = weightStep(s);
      const isHot = !!pr && word[i] === hot && hot >= 0;
      const si = isHot ? 6 : setIx[i]; // the highlighted word: its letters in the action colour, no block
      ctx.globalAlpha = Math.min(1, 0.03 + 0.97 * s) * (isHot ? 1 : light + (1 - light) * lift[i]);
      ctx.drawImage(atlas, gi * aw, (si * 4 + v) * ah, aw, ah, Math.round(x * dpr), Math.round(y * dpr), aw, ah);
    }
    ctx.globalAlpha = 1;
    lastDraw = now;
    if (!drawn) {
      drawn = true;
      opts.onFirstDraw?.();
    }
  }

  function loop(now: number) {
    raf = 0;
    if (!visible || document.hidden || !motionOn()) return;
    if (pointer || now < introUntil || now - lastDraw > 32) draw(now); // idle ambient at about 30 fps
    raf = requestAnimationFrame(loop);
  }
  const kick = () => {
    if (!raf && visible && motionOn()) raf = requestAnimationFrame(loop);
  };

  function onMove(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    findHot();
    kick();
  }
  function onLeave() {
    pointer = null;
    hot = -1;
  }
  function replay() {
    const now = performance.now();
    const m = motionOn();
    t0 = now;
    introUntil = m ? now + 1400 : 0;
    for (let i = 0; i < N; i++) {
      cur[i] = m ? 0 : rest(base[i]);
      over[i] = -1;
    }
    draw(now);
    kick();
  }

  target.addEventListener("pointermove", onMove);
  target.addEventListener("pointerdown", onMove);
  target.addEventListener("pointerleave", onLeave);
  target.addEventListener("pointercancel", onLeave);
  const ro = new ResizeObserver(() => resize());
  const io = new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    kick();
  });
  document.addEventListener("visibilitychange", kick);
  mq.addEventListener("change", replay);
  // Light or dark can change while the page is open (the system's own switch): the letters are drawn again in the
  // new mode's colours, as the rest of the page restyles itself.
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");
  const restyle = () => {
    resize();
    kick();
  };
  scheme.addEventListener("change", restyle);

  W = canvas.getBoundingClientRect().width || canvas.width;
  cw = W / C;
  chh = cw / CELL_ASPECT;
  resize();
  replay();
  ro.observe(canvas);
  io.observe(canvas);

  // Redraw once the brand font has loaded: the first frame may use the fallback. This waits for all three weights,
  // where the reference waits for the 700 only: most letters are drawn in the 400 and the darkest in the 800.
  let destroyed = false;
  Promise.all(["400", "700", "800"].map((w) => document.fonts.load(`${w} 16px "JetBrains Mono"`))).then(
    () => {
      if (destroyed) return;
      buildAtlas();
      draw(performance.now());
    },
    () => {},
  );

  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", kick);
      mq.removeEventListener("change", replay);
      scheme.removeEventListener("change", restyle);
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerdown", onMove);
      target.removeEventListener("pointerleave", onLeave);
      target.removeEventListener("pointercancel", onLeave);
    },
  };
}
