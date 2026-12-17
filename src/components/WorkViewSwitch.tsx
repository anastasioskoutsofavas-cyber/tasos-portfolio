"use client";

import { useSyncExternalStore } from "react";
import { onWorkView, setWorkView, workView, type WorkView } from "@/lib/work-view";
import s from "./WorkList.module.css";

const VIEWS: [WorkView, string][] = [
  ["list", "List"],
  ["cards", "Cards"],
];

/**
 * Above the work: the cards, or the same work as a list. Which one looks chosen follows the page's `data-work-view` in
 * CSS, so it is right from the first paint; its state for assistive tech (aria-pressed) follows once the page has run.
 * The server can't know the screen, so its HTML says the list, the layout a page without scripts keeps.
 */
export function WorkViewSwitch() {
  const view = useSyncExternalStore(onWorkView, workView, (): WorkView => "list");
  return (
    <div role="group" aria-label="View" className={s.views}>
      {VIEWS.map(([v, label]) => (
        <button key={v} type="button" aria-pressed={view === v} data-view={v} className={s.view} onClick={() => setWorkView(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}
