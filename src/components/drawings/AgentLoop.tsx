import { agentLoop, fixLoop } from "@/content/diagrams";
import { Diagram } from "./Diagram";

/** The agent loop: the task queue, the brain, the memory, and status synced back, in one repo, through MCP. */
export function AgentLoop() {
  return <Diagram spec={agentLoop} />;
}

/** When a check fails: find why, write a corrective, build again, until 100%; then out to approval. */
export function FixLoop() {
  return <Diagram spec={fixLoop} />;
}
