import { WORK } from "@/content/places";
import { tokens } from "@/tokens/tokens";

const T = tokens.terminal.window.title;

/** What the home page's title says after the name: a line for each reload, in turn (nextWelcome). */
export const WELCOME: readonly string[] = T.welcome;

/**
 * The site's own pages, by path. A work page goes under Work, named as the work list names it: the link you followed.
 * The names come from the terminal's small index of the work (src/content/places.ts), kept in step with the list by
 * test: the window is on every page, and the list itself carries every project's words.
 */
const PAGES = new Map<string, string[]>([
  ["/work/", ["Work"]],
  ["/cv/", ["CV"]],
  ["/design-system/", ["Design system"]],
  ["/word-ascii/", ["Word-ASCII"]],
  ...WORK.map(([key, name]): [string, string[]] => [`/work/${key}/`, ["Work", name]]),
]);

/**
 * Where you are, for the Terminal window's title: the breadcrumb after the name ("Tasos — Work — Booking engine").
 * The home page has none, as a welcome takes its place. Any other path is Not found, as the server's 404 page is, so
 * the static page and the browser name it alike.
 */
export function crumbs(path: string): string[] {
  const trimmed = path.replace(/^\/+|\/+$/g, "");
  if (!trimmed) return [];
  return PAGES.get(`/${trimmed}/`) ?? ["Not found"];
}

/** Where the visit keeps the welcome it said last. */
const WELCOMED = "terminal:welcome";

/**
 * The home page's welcome for this load: the line after the one the visit said last, round and round, and any of
 * them for the visit's first. It is kept for the visit only (sessionStorage), as the window's own state is. When
 * the visit can't be stored, every load still gets a welcome.
 */
export function nextWelcome(store: Pick<Storage, "getItem" | "setItem"> | null, random: () => number = Math.random): string {
  let last: number | null = null;
  try {
    const saved = store?.getItem(WELCOMED) ?? "";
    if (/^\d+$/.test(saved) && Number(saved) < WELCOME.length) last = Number(saved);
  } catch {
    last = null;
  }
  const next = last === null ? Math.floor(random() * WELCOME.length) % WELCOME.length : (last + 1) % WELCOME.length;
  try {
    store?.setItem(WELCOMED, String(next));
  } catch {
    // The visit can't keep it: the next load picks afresh.
  }
  return WELCOME[next];
}

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: T.timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** London's time to the minute, on a 24-hour clock ("16:48"), whatever the visitor's own time zone. */
export function londonTime(at: Date): string {
  return clock.format(at);
}

const calendar = new Intl.DateTimeFormat("en-GB", { timeZone: T.timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric" });

/**
 * The Terminal's answer to the time or the date, read from the UK's clock when it answers: "It’s 16:48 on Thursday
 * 17 December 2026, UK time." The date is put together from its parts, so every browser writes it the same way.
 */
export function timeAnswer(at: Date): string {
  const part = (type: Intl.DateTimeFormatPartTypes) => calendar.formatToParts(at).find((p) => p.type === type)?.value ?? "";
  return `It’s ${londonTime(at)} on ${part("weekday")} ${part("day")} ${part("month")} ${part("year")}, UK time.`;
}
