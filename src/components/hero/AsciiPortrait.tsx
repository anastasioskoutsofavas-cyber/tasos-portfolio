"use client";

import { useEffect, useRef, useState } from "react";
import { createAsciiPortrait, type Portrait } from "@/lib/ascii-portrait";
import { portraitGrid, portraitWords } from "@/content/portrait";
import s from "./hero.module.css";

/** How strong the portrait is at rest, behind the words; the still picture is drawn at it (render-portrait-stills). */
const LIGHT = 0.6;

/**
 * The hero's portrait of Tasos, drawn in the words of his name, roles, skills and clients. The still image is
 * what loads and paints first, and all there is without JavaScript; the canvas mounts over it once the page is
 * idle, and the still hides after the canvas's first frame.
 */
export function AsciiPortrait() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    let portrait: Portrait | undefined;
    const start = () => {
      const c = canvas.current;
      if (!c) return;
      // The portrait sits behind the hero's words, so the whole hero listens for the pointer.
      portrait = createAsciiPortrait(c, {
        grid: portraitGrid,
        words: portraitWords,
        light: LIGHT,
        pointerTarget: c.closest("header") ?? c,
        onFirstDraw: () => setDrawn(true),
      });
    };
    const idle = "requestIdleCallback" in window;
    const id = idle ? window.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 200);
    return () => {
      if (idle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
      portrait?.destroy();
    };
  }, []);

  return (
    <figure className={s.portrait} data-drawn={drawn ? "" : undefined}>
      <div className={s.frame}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp */}
        <img
          className={s.still}
          src="/hero/portrait-600.webp"
          srcSet="/hero/portrait-600.webp 600w, /hero/portrait-800.webp 800w, /hero/portrait-1200.webp 1200w"
          sizes="(min-width: 992px) min(calc(100vh - 64px), 760px), min(110vw, 560px)"
          width={600}
          height={600}
          alt=""
          fetchPriority="high"
        />
        <canvas
          ref={canvas}
          className={s.canvas}
          role="img"
          aria-label="Portrait of Tasos Koutsofavas drawn in the words of his name, roles, skills and clients"
        />
      </div>
    </figure>
  );
}
