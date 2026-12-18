/**
 * The greeting's first words follow the visitor's own clock, as a person greets: good morning from 5, good afternoon
 * from noon, good evening from 6pm, and hello through the night, from 11pm. Each part runs until its hour.
 */
const PARTS: readonly (readonly [until: number, words: string])[] = [
  [5, "Hello!"],
  [12, "Good morning!"],
  [18, "Good afternoon!"],
  [23, "Good evening!"],
  [24, "Hello!"],
];

export function greetingFor(hour: number): string {
  return (PARTS.find(([until]) => hour < until) ?? PARTS[0])[1];
}

/** The attribute on the greeting's first words (src/components/hero/Hello.tsx), which the script below finds. */
export const GREETING_WORDS = "data-greeting-words";

/**
 * The same words, set by a script in the page just after the Terminal window (src/app/layout.tsx), so they are right
 * from the first paint, before the site's code loads. Without JavaScript the page says hello.
 */
export const GREETING_SCRIPT = `(function(){var w=document.querySelector("[${GREETING_WORDS}]"),h=new Date().getHours(),p=${JSON.stringify(PARTS)};if(!w)return;for(var i=0;i<p.length;i++)if(h<p[i][0]){w.textContent=p[i][1];return}})()`;
