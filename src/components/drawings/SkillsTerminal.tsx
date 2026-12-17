import { Marker } from "./Diagram";
import s from "./drawings.module.css";

const skills = ["Corrective", "Build", "Probe", "Token sync"];

/** A designer runs a skill from the terminal with a Figma link. The terminal is a drawing, with placeholder content. */
export function SkillsTerminal() {
  return (
    <figure className={s.drawing} data-drawing="skills">
      <h3 className={s.title}>Skills, run from the terminal</h3>
      <div className={s.terminal} aria-hidden="true">
        <div className={s.terminalBar}>
          <span className={s.dots}>
            <i />
            <i />
            <i />
          </span>
          <span>Terminal</span>
        </div>
        <pre className={s.terminalBody}>
          <span className={s.prompt}>$ corrective figma.com/design/…/Pricing-card</span>
          {"\n"}
          <span className={s.ok}>✓</span> corrective brief written{"\n"}
          <span className={s.prompt}>$ build figma.com/design/…/Pricing-card</span>
          {"\n"}
          <span className={s.ok}>✓</span> tokens in step with Figma{"\n"}
          <span className={s.ok}>✓</span> components: Card, Price, Badge{"\n"}
          <span className={s.ok}>✓</span> checks: visual, pixel-diff, tokens: 100%{"\n"}
          <span className={s.next}>→</span> asking for approval in Slack
        </pre>
      </div>
      <ul className={s.skills}>
        {skills.map((skill) => (
          <li key={skill}>
            <Marker kind="agent" size={16} />
            {skill}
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
