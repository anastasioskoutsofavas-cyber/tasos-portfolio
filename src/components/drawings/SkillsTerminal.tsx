import { Chip } from "./Diagram";
import s from "./drawings.module.css";

const skills = ["Corrective", "Token corrective", "Build", "Probe", "Extraction", "Token sync"];

/** The prompt's folder and git branch, as zsh shows them. */
const where = (
  <>
    <span className={s.cwd}>library</span> <span className={s.branch}>(main)</span>{" "}
  </>
);

/** A designer runs a skill from the terminal with a Figma link. The terminal is a drawing, with placeholder content. */
export function SkillsTerminal() {
  return (
    <figure className={s.drawing} data-drawing="skills">
      <h3 className={s.title}>Skills, run from the terminal</h3>
      <div className={`${s.terminal} on-dark`} data-part="terminal" aria-hidden="true">
        <div className={s.terminalBar} data-part="bar">
          <span className={s.lights} data-part="lights">
            <i />
            <i />
            <i />
          </span>
          <span className={s.terminalTitle} data-part="title">
            library — zsh — 80×24
          </span>
        </div>
        <pre className={s.terminalBody}>
          <span className={s.dim}>Last login: Thu Dec 17 09:12:04 on ttys002</span>
          {"\n"}
          {where}
          <span className={s.prompt}>$ corrective figma.com/design/…/Pricing-card</span>
          {"\n"}
          <span className={s.ok}>✓</span> corrective brief written{"\n"}
          {where}
          <span className={s.prompt}>$ build figma.com/design/…/Pricing-card</span>
          {"\n"}
          <span className={s.ok}>✓</span> tokens in step with Figma{"\n"}
          <span className={s.ok}>✓</span> components: Card, Price, Badge{"\n"}
          <span className={s.ok}>✓</span> checks: visual, pixel-diff, tokens: 100%{"\n"}
          <span className={s.next}>→</span> asking for approval in Slack{"\n"}
          {where}
          <span className={s.prompt}>$</span> <span className={s.cursor} data-part="cursor" />
        </pre>
      </div>
      <ul className={s.skills}>
        {skills.map((skill) => (
          <li key={skill}>
            <Chip name={skill} kind="agent" as="Skill" />
          </li>
        ))}
        <li className={s.more}>and more</li>
      </ul>
      <p className={s.caption}>
        A designer runs a skill with a Figma link, and the terminal builds Webflow, React, Next.js or Astro components.
        Each skill is picked for the job, learns from the flow and improves itself.
      </p>
    </figure>
  );
}
