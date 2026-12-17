import { agentLoop, figmaLoop, fixLoop } from "@/content/diagrams";
import { Diagram } from "./Diagram";

/** The agent loop: the task queue, the brain, the memory, and status synced back, in one repo, through MCP. */
export function AgentLoop() {
  return <Diagram spec={agentLoop} />;
}

/** When Figma isn't ready: an issue in GitHub tells the designers what to fix, and the build waits for them. */
export function FigmaLoop() {
  return <Diagram spec={figmaLoop} />;
}

/** When a check fails: find why, write a corrective, build again, until 100%; then out to approval. */
export function FixLoop() {
  return <Diagram spec={fixLoop} />;
}
