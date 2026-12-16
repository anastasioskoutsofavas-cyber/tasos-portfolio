import s from "./drawings.module.css";

type Node = [name: string, detail: string];

/** Four steps drawn on a circle, each leading to the next; `centre` is written inside it. */
function Ring({ name, title, nodes, centre }: { name: string; title: string; nodes: Node[]; centre: string }) {
  return (
    <figure className={s.drawing} data-drawing={name}>
      <h3 className={s.title}>{title}</h3>
      <div className={s.loop}>
        <svg viewBox="0 0 100 100" className={s.ring} aria-hidden="true" focusable="false">
          <circle cx="50" cy="50" r="38" className={s.line} />
          {[45, 135, 225, 315].map((angle) => (
            <path key={angle} d="M48 9.5L51.5 12L48 14.5" transform={`rotate(${angle} 50 50)`} className={s.line} />
          ))}
        </svg>
        <ol className={s.loopSteps}>
          {nodes.map(([step, detail]) => (
            <li key={step} className={s.loopStep}>
              <strong className={s.name}>{step}</strong>
              <span className={s.detail}>{detail}</span>
            </li>
          ))}
        </ol>
        <p className={s.loopCentre}>{centre}</p>
      </div>
    </figure>
  );
}

/** The agent loop: the queue, the brain, the memory, and status back to the queue. */
export function AgentLoop() {
  return (
    <Ring
      name="loop"
      title="The agent loop"
      centre="Connected through MCP, in one repo"
      nodes={[
        ["Linear and Slack", "The task queue: Slack requests become Linear tickets every hour"],
        ["Claude", "The brain: picks up tasks under global rules"],
        ["GitHub", "The memory: issues and pull requests"],
        ["Status", "Synced back to Linear and Slack: who did what, when, and what’s next"],
      ]}
    />
  );
}

/** What happens when a check fails: find why, correct, build again. */
export function FixLoop() {
  return (
    <Ring
      name="fix"
      title="When a check fails"
      centre="Round again, until 100% on every level"
      nodes={[
        ["A check fails", "Visual regression, pixel-diff or token checks"],
        ["Find why", "Against its own rules and instructions, Figma and the code"],
        ["Write a corrective", "Rewritten from what it found"],
        ["Build again", "Then check again"],
      ]}
    />
  );
}
