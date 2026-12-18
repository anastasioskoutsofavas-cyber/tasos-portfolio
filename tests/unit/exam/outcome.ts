import { ask } from "@/lib/ask";
import type { Expected } from "./questions";

/**
 * What the terminal does with a line, as the exam writes it: an answer's id, `cmd:` a command, `show:` a page printed
 * in the terminal, `go:` a page opened, `link:` another site opened (its host), or `none`.
 */
export function outcome(line: string): string {
  const r = ask(line);
  if (r.kind === "answer") return r.entry.id;
  if (r.kind === "command") return `cmd:${r.command}`;
  if (r.kind === "show") return `show:${r.href}`;
  if (r.kind === "go") return r.external ? `link:${new URL(r.href).hostname.replace(/^www\./, "")}` : `go:${r.href}`;
  return "none";
}

/** Whether what the terminal did is one of the answers the exam allows. */
export const right = (got: string, expected: Expected) => expected.split("|").includes(got);

/** The lines the terminal got wrong, each as `"question" → what it did (expected …)`. */
export const misses = (exam: readonly (readonly [string, Expected])[]) =>
  exam.flatMap(([q, e]) => {
    const got = outcome(q);
    return right(got, e) ? [] : [`${JSON.stringify(q)} → ${got} (expected ${e})`];
  });
