import s from "./VoyDiagram.module.css";

const pipeline = [
  ["Figma link", "The design to build"],
  ["Corrective brief", "The design is checked and fixed before the build"],
  ["Tokens", "Figma variables and modes"],
  ["Components", "Atomic and slot-based"],
  ["One source, four outputs", "Webflow, React, Next.js and Astro"],
  ["Checks", "Playwright visual regression, pixel-diff and token checks"],
];

const loop = [
  ["Linear and Slack", "The task queue"],
  ["Claude", "The brain: picks up tasks under global rules"],
  ["GitHub", "The memory: issues and pull requests"],
  ["Status", "Synced back to Linear and Slack"],
];

function Flow({ title, steps, cycle = false }: { title: string; steps: string[][]; cycle?: boolean }) {
  return (
    <figure className={s.figure}>
      <h3 className={s.title}>{title}</h3>
      <ol role="list" className={`${s.steps} ${cycle ? s.cycle : ""}`}>
        {steps.map(([name, detail]) => (
          <li key={name} className={s.step}>
            <strong>{name}</strong>
            <span>{detail}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** Voy's pipeline, drawn for this portfolio from the CV's description. No Voy screens or code. */
export function VoyDiagram() {
  return (
    <div className={s.wrap}>
      <Flow title="From Figma to tested code" steps={pipeline} />
      <Flow title="The agent loop" steps={loop} cycle />
    </div>
  );
}
