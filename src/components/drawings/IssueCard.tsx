import { Flow } from "./Diagram";
import d from "./diagram.module.css";
import s from "./drawings.module.css";

/** The page watcher: any change to a Figma page raises an issue, and AI decides whether to build it. */
export function IssueCard() {
  return (
    <figure className={s.plugin}>
      <h4 className={s.pluginTitle}>The page watcher</h4>
      <div className={s.mock} aria-hidden="true">
        <div className={s.mockBar}>
          <span className={d.tag}>Issue</span>
          <span>Page changed: Pricing</span>
        </div>
        <p className={s.mockMeta}>2 frames edited in Figma</p>
        <div className={s.mockRule} />
        <p className={s.mockLabel}>AI decides</p>
        <div className={s.choices}>
          <span className={s.choiceSolid}>Build</span>
          <span className={s.choiceOutline}>Skip</span>
        </div>
      </div>
      <Flow
        join="handoff"
        steps={[
          { name: "Page changed", kind: "person" },
          { name: "AI decides: build or skip", kind: "check" },
        ]}
      />
      <p className={s.caption}>
        Any change to a Figma page, by anyone, raises an issue, so the AI can check it and decide whether to build it.
      </p>
    </figure>
  );
}
