"use client";

import { usePathname } from "next/navigation";
import { site } from "@/content/site";
import { SectionLink } from "../SectionLink";
import { CommandLine } from "./CommandLine";
import { Hello } from "./Hello";
import { HeroWindow } from "./HeroWindow";
import s from "./hero-window.module.css";

/**
 * The site's Terminal window, in the root layout so it follows you from page to page as it is. On the home page its
 * greeting is the page's headline (its h1); on every other page the page has its own, and the greeting is a message.
 * Its first words follow the visitor's time of day ("Good evening!"): see Hello.
 */
export function Terminal() {
  const path = usePathname();
  const home = path === "/" || path === "";
  const Greeting = home ? "h1" : "p";
  return (
    <aside aria-label="Terminal">
      <HeroWindow home={home}>
        <Greeting className={s.greeting} data-greeting="">
          <Hello /> I’m an <SectionLink href="/cv/">AI-first Design Engineer</SectionLink> and
          the founder of <a href={site.outboxed}>Outboxed</a>. I bridge design
          and development with a systematic approach to Form &amp; Function.
        </Greeting>
        <CommandLine />
      </HeroWindow>
    </aside>
  );
}
