/**
 * Round 4's fresh held-out questions, sealed before any of round 4's training was committed. Three writers, who saw
 * only round 3's briefs (no answer's phrases, no earlier round's questions), wrote them: a recruiter's questions (a),
 * a visitor's (b), and lines in other languages, greetings, follow-ups and long questions in several parts (c). They
 * stay unread until the terminal's training is frozen; then labellers who haven't seen the terminal's phrases label
 * them from the catalogue of written answers, the labels are sealed, and the questions run once.
 *
 * Decided here, before the run:
 * - The number reported first is the share right of a's and b's lines that aren't already among the 2,993 questions
 *   known before round 4 trained (the trained ones, rounds 1 to 3), compared in lower case without accents or marks,
 *   with every letter and digit of any alphabet kept and the rest as spaces. A repeat of a known question can't
 *   flatter it. Round 3's was 65.7%.
 * - If it is under 71.7% (round 3's plus 6 points, about twice what two sets of this size differ by on their own),
 *   the rounds stop: the report says the matching has levelled off, and a different way of matching is the owner's
 *   call. No round 5 is started.
 * - Every set's share right, the repeats' share, and the labellers' hard marks are reported beside it.
 */
export const FRESH = {
  a: { lines: 295, sha256: "b5b7e04635846f99f2a3a3bd6e0b4e9485dd942ffb7cac655c901faeb22443d3" },
  b: { lines: 292, sha256: "5dd580bec990eedb66d921b76ff55a10057fa9f588c6b670e16052f0d56976f5" },
  c: { lines: 295, sha256: "c4c7546d1d9addb07f46f2188abc002f92528d75cc701586fd702414bf4a608b" },
} as const;

/**
 * Their labels, fixed before the one scoring run: each line's right outcomes, written from the catalogue of written
 * answers by labellers who hadn't seen the terminal's phrases, nor any earlier round's questions, labels or rulings,
 * checked by script against the questions above, and passed through round 1's three rulings (which changed none). A
 * labeller marked a line it found hard to decide ("hard": 80 in a, 57 in b, 71 in c); the mark is reported, never
 * scored. The run scores the terminal as deployed in deploy 49: its matcher and answers as committed in ac22683.
 */
export const LABELLED = {
  a: { lines: 295, sha256: "0047a0242c2061f27a6da0b5b69c1467d5e95cc366413bb59963b203eaa23496" },
  b: { lines: 292, sha256: "b2ba45e8763b7b20f2df454ea29be5cd88afbba13d746db4721dff8493b9d4b0" },
  c: { lines: 295, sha256: "d0997e4a28ac3297a2c03755e7e8f1d623f573d87df62a205623c8da2a8f864c" },
} as const;

/**
 * The third of round 3's questions held back from round 4's training: those whose question's sha256, read as its
 * first eight hex digits, divides by 3 (305 of 919). The rules are made on the other two thirds; this third is
 * scored once, to see whether they reach questions they weren't made on, before it is trained on too. Its identity:
 * the sha256 of its lines, each "set<TAB>question", sorted, joined by newlines.
 */
export const HELD_BACK = { lines: 305, sha256: "6b02d58c99cf61697c3f155b677025821305a8f4a5781a80049d7fa5ea63fb4d" } as const;
