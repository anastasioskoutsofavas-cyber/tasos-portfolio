import s from "./drawings.module.css";

const nodes = [
  ["Linear and Slack", "The task queue"],
  ["Claude", "The brain: picks up tasks under global rules"],
  ["GitHub", "The memory: issues and pull requests"],
  ["Status", "Synced back to Linear and Slack"],
];

/** The agent loop, drawn as a circle: the queue, the brain, the memory, and status back to the queue. */
export function AgentLoop() {
  return (
    <figure className={s.drawing} data-drawing="loop">
      <h3 className={s.title}>The agent loop</h3>
      <div className={s.loop}>
        <svg viewBox="0 0 100 100" className={s.ring} aria-hidden="true" focusable="false">
          <circle cx="50" cy="50" r="38" className={s.line} />
          {[45, 135, 225, 315].map((angle) => (
            <path key={angle} d="M48 9.5L51.5 12L48 14.5" transform={`rotate(${angle} 50 50)`} className={s.line} />
          ))}
        </svg>
        <ol className={s.loopSteps}>
          {nodes.map(([name, detail]) => (
            <li key={name} className={s.loopStep}>
              <strong className={s.name}>{name}</strong>
              <span className={s.detail}>{detail}</span>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}
