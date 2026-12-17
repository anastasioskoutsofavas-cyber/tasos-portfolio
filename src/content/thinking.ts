/**
 * What the hero window says while it thinks, as Claude Code does ("Metamorphosing…"). Every word has Greek roots,
 * in UK spelling; one is picked at random each time, never the same twice in a row.
 */
export const THINKING = [
  "Metamorphosing",
  "Plethorising",
  "Atomising",
  "Synthesising",
  "Hypothesising",
  "Theorising",
  "Crystallising",
  "Harmonising",
  "Synchronising",
  "Catalysing",
  "Orchestrating",
  "Philosophising",
  "Mythologising",
  "Systematising",
  "Analysing",
  "Prototyping",
  "Choreographing",
  "Rhapsodising",
  "Kaleidoscoping",
  "Labyrinthing",
  "Odysseying",
  "Archetyping",
  "Metabolising",
  "Allegorising",
  "Anagramming",
  "Apotheosising",
  "Epiphanising",
  "Hieroglyphing",
  "Typographising",
  "Symphonising",
  "Panoramising",
  "Dramatising",
  "Strategising",
  "Characterising",
  "Emphasising",
  "Paradoxing",
] as const;

export function thinkingWord(previous?: string): string {
  let word: string;
  do word = THINKING[Math.floor(Math.random() * THINKING.length)];
  while (word === previous);
  return word;
}
