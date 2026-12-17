/**
 * The question log, read back: what visitors typed at the terminal's prompt, grouped by the answer they got, with what
 * got no answer first, most asked first: the answers to write next (src/content/knowledge.ts). The same question
 * counts once however it was typed. Used by scripts/asked-report.mjs.
 */

/** A question as it is grouped: lower case, words and numbers only. */
const plain = (q) => q.toLowerCase().replace(/[^\p{L}\p{N}']+/gu, " ").trim();

/** The questions in a group, most asked first: "  2 × what is your process". */
function counted(questions, indent) {
  const counts = new Map();
  for (const q of questions) counts.set(q, (counts.get(q) ?? 0) + 1);
  return [...counts]
    .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
    .map(([q, n]) => `${indent}${n} × ${q}`);
}

/** The report for the log's lines (one JSON object each: date, q, a). */
export function report(lines) {
  const kept = [];
  let unread = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const { date, q, a } = JSON.parse(line);
      if (typeof date !== "string" || typeof q !== "string" || typeof a !== "string") throw new Error("not a question");
      kept.push({ date, q: plain(q), a });
    } catch {
      unread++;
    }
  }
  const out = [];
  if (!kept.length) out.push("No questions kept yet.");
  else {
    const dates = kept.map((k) => k.date).sort();
    out.push(`${kept.length} question${kept.length === 1 ? "" : "s"}, ${dates[0]} to ${dates.at(-1)}`, "");
    const none = kept.filter((k) => k.a === "none").map((k) => k.q);
    out.push(`No answer (${none.length}): what to write next, in src/content/knowledge.ts`, ...counted(none, "  "), "");
    const byAnswer = new Map();
    for (const k of kept.filter((k) => k.a !== "none")) byAnswer.set(k.a, [...(byAnswer.get(k.a) ?? []), k.q]);
    out.push("Answered");
    for (const [a, qs] of [...byAnswer].sort((x, y) => y[1].length - x[1].length || x[0].localeCompare(y[0])))
      out.push(`  ${a} (${qs.length})`, ...counted(qs, "    "));
  }
  if (unread) out.push("", `${unread} line${unread === 1 ? "" : "s"} could not be read`);
  return out.join("\n");
}
