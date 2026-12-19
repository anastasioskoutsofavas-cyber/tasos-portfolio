import { describe, expect, it } from "vitest";
import { readTurns, readWindow } from "@/lib/visit-state";
import { tokens } from "@/tokens/tokens";

const MIN = tokens.terminal.window.min;
const kept = (v: unknown) => JSON.stringify(v);

describe("the window the visit kept", () => {
  const whole = { mode: "zoomed", box: { left: 120, top: 80 }, size: { cols: 72, rows: 20 } };

  it("comes back as it was kept: its state, its place and its size", () => {
    expect(readWindow(kept(whole))).toEqual(whole);
    const closed = { mode: "closed", box: null, size: { cols: MIN.cols, rows: MIN.rows } };
    expect(readWindow(kept(closed))).toEqual(closed);
  });

  it("is none where nothing was kept, or what was kept isn't a window", () => {
    for (const raw of [null, "", "{", "null", "42", '"open"', "[]", "{}"]) expect(readWindow(raw), String(raw)).toBeNull();
  });

  it("is none where any part of it can't be read, so the window opens as on a fresh visit", () => {
    const damaged = [
      { ...whole, mode: "maximised" },
      { mode: "open", box: null },
      { ...whole, size: { cols: "72", rows: 20 } },
      { ...whole, size: { cols: 72.5, rows: 20 } },
      { ...whole, size: { cols: MIN.cols - 1, rows: 20 } },
      { ...whole, size: { cols: 72, rows: MIN.rows - 1 } },
      { mode: "open", size: whole.size },
      { ...whole, box: { left: 120 } },
      { ...whole, box: { left: "120", top: 80 } },
      { ...whole, box: [120, 80] },
    ];
    for (const w of damaged) expect(readWindow(kept(w)), kept(w)).toBeNull();
  });

  it("leaves behind anything else kept with it", () => {
    expect(readWindow(kept({ ...whole, extra: "<b>", size: { ...whole.size, font: 99 } }))).toEqual(whole);
  });
});

describe("the conversation the visit kept", () => {
  const turn = { id: 1766000000000, question: "what do you do", answer: "I design and build.", ready: true };
  /** A turn as it comes back: what was kept of it, ready again in the component. */
  const back = (t: typeof turn) => ({ id: t.id, question: t.question, answer: t.answer });

  it("comes back turn by turn, each as it was kept", () => {
    const all = [
      { ...back(turn), links: [{ label: "Voy", href: "/work/voy/" }], page: "/work/voy/" },
      { id: 2, question: "", answer: "How’s your day going?", days: true },
      { id: 3, question: "can you fly", answer: "I don’t have a written answer for that yet.", handover: true },
      { id: 4, question: "?", answer: "Ask me anything.", write: true },
      { id: 5, question: "message", answer: "Sent.", sent: true },
    ];
    expect(readTurns(kept(all.map((t) => ({ ...t, ready: true }))))).toEqual(all);
  });

  it("is an empty conversation where nothing was kept, or what was kept isn't a list", () => {
    for (const raw of [null, "", "[", "null", "{}", '"turns"', "42"]) expect(readTurns(raw), String(raw)).toEqual([]);
  });

  it("drops a turn it can't read whole, and keeps the rest", () => {
    const list = [
      turn,
      null,
      7,
      "words",
      [],
      { ...turn, id: 2, question: { text: "not words" } },
      { ...turn, id: 3, answer: ["not", "words"] },
      { ...turn, id: "4" },
      { id: 5, answer: "No question kept." },
      { ...turn, answer: "The same id again: two turns can't share one." },
      { ...turn, id: 6, answer: "Kept too." },
    ];
    expect(readTurns(kept(list))).toEqual([back(turn), { ...back(turn), id: 6, answer: "Kept too." }]);
  });

  it("keeps a turn whose links can't be read without them, and of a list only the links it can read", () => {
    expect(readTurns(kept([{ ...turn, links: "not a list" }]))).toEqual([back(turn)]);
    const links = [{ label: "Voy", href: "/work/voy/", extra: 1 }, { label: "No address" }, null, { label: 3, href: "/" }];
    expect(readTurns(kept([{ ...turn, links }]))).toEqual([{ ...back(turn), links: [{ label: "Voy", href: "/work/voy/" }] }]);
  });

  it("keeps a mark only where it was set, and a page only by its address", () => {
    const odd = { ...turn, handover: "yes", write: 1, sent: false, days: null, page: 42 };
    expect(readTurns(kept([odd]))).toEqual([back(turn)]);
  });

  it("never brings back what a visitor answered for a message, or anything else kept with a turn", () => {
    const more = { ...turn, lines: [["Your name", "Jane"]], word: "Thesaurising", html: "<b>" };
    expect(readTurns(kept([more]))).toEqual([back(turn)]);
  });
});
