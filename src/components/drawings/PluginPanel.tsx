import { Flow } from "./Diagram";
import { IssueCard } from "./IssueCard";
import d from "./diagram.module.css";
import s from "./drawings.module.css";

const tokens = [
  { swatch: s.swatchSolid, figma: "color / brand", web: "--color-brand" },
  { swatch: s.swatchAccent, figma: "color / accent", web: "--color-accent" },
  { swatch: s.swatchLine, figma: "space / 4", web: "1rem" },
];

/** The token plugin, drawn as a placeholder plugin panel. */
function TokenPlugin() {
  return (
    <figure className={s.plugin}>
      <h4 className={s.pluginTitle}>The token plugin</h4>
      <div className={s.mock} aria-hidden="true">
        <div className={s.mockBar}>
          <span className={s.dots}>
            <i />
            <i />
            <i />
          </span>
          <span>Tokens to code</span>
        </div>
        <ul className={s.tokenRows}>
          {tokens.map((t) => (
            <li key={t.web}>
              <span className={`${s.swatch} ${t.swatch}`} />
              <span>{t.figma}</span>
              <span className={s.arrowText}>→</span>
              <code>{t.web}</code>
            </li>
          ))}
        </ul>
        <span className={s.choiceSolid}>Push to GitHub</span>
      </div>
      <Flow
        steps={[
          { name: "Token values", kind: "agent", as: "Plugin" },
          { name: "Web variables", kind: "agent", as: "Plugin" },
          { name: "Push to GitHub", kind: "agent", as: "Plugin" },
        ]}
      />
      <p className={s.caption}>
        Turns Figma token values into web values, adds them to the code’s variables and pushes them to GitHub.
      </p>
    </figure>
  );
}

/**
 * The two Figma plugins: ways in from Figma beside the Figma link. Drawn in the same terminal window as the diagrams,
 * the title in its bar, and said in words under it, as a diagram's are.
 */
export function PluginPanel() {
  return (
    <figure className={s.drawing} data-drawing="plugins">
      <div className={d.window}>
        <div className={d.windowBar}>
          <span className={d.lights} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <h3 className={`${s.title} ${d.windowTitle}`}>The two Figma plugins</h3>
        </div>
        <div className={`${s.plugins} ${d.windowBody}`}>
          <TokenPlugin />
          <IssueCard />
        </div>
      </div>
      <p className={s.caption}>
        Beside the Figma link, the design team uses two plugins that bring changes in from Figma.{" "}
        <span>Both work through Linear and GitHub, so the process knows who changed what, when, and what happens next.</span>
      </p>
    </figure>
  );
}
