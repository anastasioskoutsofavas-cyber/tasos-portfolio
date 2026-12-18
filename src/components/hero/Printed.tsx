import { Fragment, type MouseEvent, type ReactNode } from "react";
// Its types only: the printouts themselves, and the work's words in them, load when one is asked for (CommandLine).
import type { Bit, Block, Printout } from "@/lib/printouts";
import { SectionLink } from "@/components/SectionLink";
import { Message } from "@/components/term/Term";
import s from "./printed.module.css";

/** Picking a name in a printout: it prints that page, as if typed. */
export type OnShow = (page: string, label: string, e: MouseEvent<HTMLButtonElement>) => void;

/** A page here: its address ends in "/", or names a part of one ("/work/voy/#how"). Anything else here is a file. */
const isPage = (href: string) => /\/(#[\w-]+)?$/.test(href);

/**
 * A link: a page here goes in the same tab and window, a full address (or a page of its own) in a new tab. A file
 * here is a plain link, as on its page: the router would load it as a page.
 */
function To({ href, newTab, download, children }: { href: string; newTab?: boolean; download?: boolean; children: ReactNode }) {
  if (newTab || /^https?:/.test(href))
    return (
      <a href={href} target="_blank" rel={newTab ? "noopener" : "noopener noreferrer"}>
        {children}
        <span className="visually-hidden"> (opens in a new tab)</span>
      </a>
    );
  if (download || !isPage(href))
    return (
      <a href={href} download={download || undefined}>
        {children}
      </a>
    );
  return <SectionLink href={href}>{children}</SectionLink>;
}

function Bits({ bits, onShow }: { bits: Bit[]; onShow: OnShow }) {
  return (
    <>
      {bits.map((b, i) =>
        typeof b === "string" ? (
          <Fragment key={i}>{b}</Fragment>
        ) : "type" in b ? (
          <span key={i} data-type={b.type}>
            {b.type}
          </span>
        ) : "ansi" in b ? (
          <span key={i} data-ansi={b.ansi} style={{ color: `var(--ansi-${b.ansi})` }}>
            {b.ansi}
          </span>
        ) : "code" in b ? (
          <code key={i}>{b.code}</code>
        ) : "glyph" in b ? (
          <span key={i} aria-hidden="true">
            {b.glyph}
          </span>
        ) : "muted" in b ? (
          <span key={i} className={s.muted}>
            {b.muted}
          </span>
        ) : "strong" in b ? (
          <strong key={i}>{b.strong}</strong>
        ) : "link" in b ? (
          <To key={i} href={b.href}>
            {b.link}
          </To>
        ) : (
          <button key={i} type="button" className={s.pick} onClick={(e) => onShow(b.show, b.label, e)}>
            {b.label}
          </button>
        ),
      )}
    </>
  );
}

function Part({ b, onShow }: { b: Block; onShow: OnShow }) {
  if ("h" in b)
    return (
      <p className={s.h} data-heading="">
        {b.h}
      </p>
    );
  if ("h3" in b)
    return (
      <p className={s.h3} data-subheading="">
        {b.h3}
      </p>
    );
  if ("p" in b)
    return (
      <p className={b.tight ? s.tight : undefined}>
        <Bits bits={b.p} onShow={onShow} />
      </p>
    );
  if ("ul" in b || "ol" in b) {
    const List = "ul" in b ? "ul" : "ol";
    const items = "ul" in b ? b.ul : b.ol;
    return (
      <List
        role="list"
        className={"ul" in b ? `${s.ul}${b.tight ? ` ${s.tight}` : ""}` : s.ol}
        data-kind={"ul" in b ? b.kind : undefined}
      >
        {items.map((item, i) => (
          <li key={i}>
            <Bits bits={item} onShow={onShow} />
          </li>
        ))}
      </List>
    );
  }
  if ("dl" in b)
    return (
      <dl className={s.dl}>
        {b.dl.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    );
  return (
    <ul role="list" className={s.links}>
      {b.links.map((l) => (
        <li key={l.href}>
          <To href={l.href} newTab={l.newTab} download={l.download}>
            {l.label}
          </To>
        </li>
      ))}
    </ul>
  );
}

/**
 * A page printed in the terminal, the owner's "terminal view": a ● message with its title, which links the page, and
 * the line under it, then the page's words as terminal text, in the window's one size and its colours. Screen readers
 * hear the title as it comes; the rest waits in the log to be read, rather than read out whole.
 */
export function Printed({ p, onShow }: { p: Printout; onShow: OnShow }) {
  return (
    <div className={s.printed} data-printout={p.page} data-kind={p.kind}>
      <Message>
        <p className={s.title}>
          <SectionLink href={p.page}>{p.title}</SectionLink>
        </p>
        <p className={s.sub}>
          <Bits bits={p.sub} onShow={onShow} />
        </p>
        <div className={s.body} aria-live="off">
          {p.body.map((b, i) => (
            <Part key={i} b={b} onShow={onShow} />
          ))}
        </div>
      </Message>
    </div>
  );
}
