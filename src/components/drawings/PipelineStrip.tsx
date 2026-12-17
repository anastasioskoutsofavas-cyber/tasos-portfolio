import { pipeline } from "@/content/diagrams";
import { Diagram, DiagramMini } from "./Diagram";
import d from "./diagram.module.css";

/**
 * From a Slack request to a library release: two lanes, people and skills, in the diagram language.
 * `compact` is the home card's version on the blue panel: shapes, lines and names only, hidden from
 * screen readers (the card's own text says it).
 */
export function PipelineStrip({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <figure className={d.compact} data-drawing="pipeline" aria-hidden="true">
        <DiagramMini spec={pipeline} />
      </figure>
    );
  }
  return <Diagram spec={pipeline} />;
}
