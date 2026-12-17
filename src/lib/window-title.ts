import { workList } from "@/content/work-list";
import { tokens } from "@/tokens/tokens";

const T = tokens.terminal.window.title;

/** The site's own pages, by path. A work page is named as the work list names it: the link you followed. */
const PAGES = new Map<string, string>([
  ["/", T.home],
  ["/cv/", "CV"],
  ["/design-system/", "Design system"],
  ["/word-ascii/", "Word-ASCII"],
  ...workList().flatMap((item) => (item.href?.startsWith("/work/") ? [[item.href, item.name] as [string, string]] : [])),
]);

/**
 * Where you are, for the Terminal window's title: the breadcrumb after the name. Any other path is Not found, as
 * the server's 404 page is, so the static page and the browser name it alike.
 */
export function pageName(path: string): string {
  const trimmed = path.replace(/^\/+|\/+$/g, "");
  return PAGES.get(trimmed ? `/${trimmed}/` : "/") ?? "Not found";
}

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: T.timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** London's time to the minute, on a 24-hour clock ("16:48"), whatever the visitor's own time zone. */
export function londonTime(at: Date): string {
  return clock.format(at);
}
