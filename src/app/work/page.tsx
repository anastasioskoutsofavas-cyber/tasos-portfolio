import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { WorkList } from "@/components/WorkList";
import { pageMeta } from "@/lib/page-meta";
import s from "./page.module.css";

export const metadata: Metadata = pageMeta("/work/", {
  title: "Work",
  description: "All my work, the case studies first: each project opens its own page, with its pictures and its links.",
});

/**
 * The work page: all the work, opening on the cards (the owner's call), the list a click away. The nav's Work and a
 * typed work come here, a page of its own: going to it is a move nothing undoes, as a jump down the home page to its
 * work was not. No title shows, as on the home page: the work is the page. Screen readers hear its name.
 */
export default function WorkPage() {
  return (
    <>
      <main id="main" className={`${s.main} gutter`}>
        <h1 className="visually-hidden">Work</h1>
        <section id="work" aria-labelledby="all-projects">
          <h2 id="all-projects" className="visually-hidden">
            All projects
          </h2>
          <WorkList page="work" />
        </section>
      </main>
      <Footer />
    </>
  );
}
