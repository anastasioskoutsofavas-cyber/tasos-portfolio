/**
 * London's weather in the terminal ("what's the weather in london?"). The site's own handler (public/api/weather.php)
 * asks Open-Meteo every 20 minutes at most: the visitor's browser only ever asks this site. Off the live site there is
 * no handler, and the terminal says it can't see the sky (the "weather" answer, src/content/knowledge.ts).
 */
export const WEATHER_URL = "/api/weather.php";

/** The temperature in whole degrees C, the sky as a WMO weather code, and whether it's day there. */
export type Reading = { t: number; code: number; day: boolean };

/** Credit for the readings, which are CC BY 4.0: shown under each answer. */
export const WEATHER_CREDIT = { label: "Weather by Open-Meteo", href: "https://open-meteo.com/" };

/** A reading from the handler, or null for anything else (off the live site, the address answers with something else). */
export function reading(data: unknown): Reading | null {
  if (typeof data !== "object" || data === null) return null;
  const { t, code, day } = data as Record<string, unknown>;
  return Number.isInteger(t) && Math.abs(t as number) <= 50 && Number.isInteger(code) && (code as number) >= 0 && (code as number) <= 99 && typeof day === "boolean"
    ? { t: t as number, code: code as number, day }
    : null;
}

/** Each sky (by its WMO codes) in a word, and what to say about it. */
const SKIES: [codes: number[], words: string, after: string][] = [
  [[0], "sunny", ", rare enough to mention."],
  [[1, 2], "partly cloudy", ", which counts as a good day here."],
  [[3], "grey", ", as usual."],
  [[45, 48], "foggy", ": very atmospheric."],
  [[51, 53, 55, 56, 57], "drizzling", ": the classic."],
  [[61, 63, 65, 66, 67, 80, 81, 82], "raining", ": good weather for staying in and building things."],
  [[71, 73, 75, 77, 85, 86], "snowing", ", which stops the whole city."],
  [[95, 96, 99], "thundery", ": one to watch from the window."],
];

/** The temperature in whole degrees C ("8°C"); below zero with a true minus sign, as typeset, read as "minus". */
export function degrees(t: number): string {
  return `${t < 0 ? "−" : ""}${Math.abs(t)}°C`;
}

/** What it's like in London, in a sentence: "It’s 8°C and raining in London: good weather for staying in…" */
export function weatherLine({ t, code, day }: Reading): string {
  if (!day && code <= 2) return `It’s ${degrees(t)} and clear in London tonight.`;
  const sky = SKIES.find(([codes]) => codes.includes(code));
  return sky ? `It’s ${degrees(t)} and ${sky[1]} in London${sky[2]}` : `It’s ${degrees(t)} in London.`;
}

/** The sky as one of the window title's icons (src/components/hero/Sky.tsx). */
export type SkyIcon = "sun" | "moon" | "part-cloud" | "cloud" | "fog" | "rain" | "snow" | "storm";

/** Each cloudier sky's icon, by its WMO codes: drizzle draws as rain. */
const ICONS: [codes: number[], icon: SkyIcon][] = [
  [[3], "cloud"],
  [[45, 48], "fog"],
  [[51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82], "rain"],
  [[71, 73, 75, 77, 85, 86], "snow"],
  [[95, 96, 99], "storm"],
];

/** The sky's icon: a clear or partly cloudy night is clear, as the terminal says; none for a code Open-Meteo doesn't report. */
export function skyIcon({ code, day }: Reading): SkyIcon | null {
  if (code <= 2) return !day ? "moon" : code === 0 ? "sun" : "part-cloud";
  return ICONS.find(([codes]) => codes.includes(code))?.[1] ?? null;
}

/** How often the window's title reads the weather again: as often as the handler asks Open-Meteo. */
export const WEATHER_EVERY = 20 * 60 * 1000;

/** Asked about later (tomorrow, tonight, the forecast), it says first that it sees only the sky now. */
const AHEAD = /\b(tomorrow|tonight|later|forecast|weekend|this week|next week|going to|will it)\b/;

/** The answer to a question about the weather: the sky now, said to be now when the question looks ahead. */
export function weatherAnswer(w: Reading, question: string): string {
  const line = weatherLine(w);
  return AHEAD.test(question.toLowerCase()) ? `I can only see London’s sky as it is now. ${line}` : line;
}

/** London's weather now, from the site's own handler: null when it can't be had within a few seconds. */
export async function londonWeather(): Promise<Reading | null> {
  try {
    const res = await fetch(WEATHER_URL, { credentials: "omit", signal: AbortSignal.timeout(5000) });
    return res.ok ? reading(await res.json()) : null;
  } catch {
    return null;
  }
}
