"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { onWorkView, setWorkView, showWorkView, workView, type WorkPage, type WorkView } from "@/lib/work-view";
import s from "./WorkList.module.css";

const VIEWS: [WorkView, string][] = [
  ["list", "List"],
  ["cards", "Cards"],
];

/**
 * Above the work: the cards, or the same work as a list. Which one looks chosen follows the page's `data-work-view` in
 * CSS, so it is right from the first paint; its state for assistive tech (aria-pressed) follows once the page has run.
 * The server can't know the screen, so its HTML says the list, the layout a page without scripts keeps. A page that
 * comes in without a reload (the nav's Work from the home page) sets its own view as it comes in, before it is drawn:
 * the head script only ran for the first page.
 */
export function WorkViewSwitch({ page }: { page: WorkPage }) {
  const view = useSyncExternalStore(onWorkView, workView, (): WorkView => "list");
  useLayoutEffect(() => showWorkView(page), [page]);
  return (
    <div role="group" aria-label="View" className={s.views}>
      {VIEWS.map(([v, label]) => (
        <button key={v} type="button" aria-pressed={view === v} data-view={v} className={s.view} onClick={() => setWorkView(page, v)}>
          {label}
        </button>
      ))}
    </div>
  );
}
