/**
 * The AI Code Components diagrams, as data, in the owner's words. Placeholder content only: no client
 * name, no screens. The drawings in src/components/drawings render these; tests check them against the
 * rules in src/lib/diagram.ts.
 */
import type { DiagramSpec } from "@/lib/diagram";

export const pipeline: DiagramSpec = {
  name: "pipeline",
  title: "From a Slack request to a library release",
  cols: 6,
  lanes: { top: "People", bottom: "Skills and agents" },
  steps: [
    { name: "Request", kind: "person", detail: "Designers and marketers ask in Slack", tools: ["Slack"], col: 0, row: "top" },
    { name: "The memory", kind: "tool", detail: "Every request and prompt lands here first", tools: ["GitHub"], col: 0, row: "bottom" },
    {
      name: "Figma check",
      kind: "check",
      repeats: true,
      detail: "Is the design ready? If not, the designers get an issue and the build waits",
      tools: ["Figma"],
      col: 1,
      row: "bottom",
    },
    {
      name: "The right prompt",
      kind: "agent",
      as: "Skill",
      detail: "Written on the go: a corrective, token corrective, build, probe or extraction",
      col: 2,
      row: "bottom",
    },
    {
      name: "Build",
      kind: "agent",
      as: "Skill",
      detail: "Webflow, React, Next.js or Astro, from tokens and atomic, slot-based components",
      tools: ["Webflow", "Ship Studio"],
      col: 3,
      row: "bottom",
    },
    { name: "Checks", kind: "check", repeats: true, detail: "Visual regression, pixel-diff and token checks, until 100%", col: 4, row: "bottom" },
    { name: "Approval", kind: "person", detail: "In Slack, by the person who asked", tools: ["Slack"], col: 5, row: "top" },
    { name: "Library release", kind: "made", focal: true, detail: "With a how-to doc", col: 5, row: "bottom" },
  ],
  lines: [
    { from: 0, to: 1, kind: "handoff", label: "Every hour", tools: ["Linear"] },
    { from: 1, to: 2, kind: "auto" },
    { from: 2, to: 3, kind: "auto" },
    { from: 3, to: 4, kind: "auto" },
    { from: 4, to: 5, kind: "auto" },
    { from: 5, to: 6, kind: "handoff", turn: "down", label: "100%" },
    { from: 6, to: 7, kind: "auto" },
  ],
};

export const figmaLoop: DiagramSpec = {
  name: "figma",
  title: "When Figma isn't ready",
  cols: 3,
  steps: [
    { name: "Figma link", kind: "agent", as: "Skill", detail: "A skill reads the design", tools: ["Figma"], col: 0, row: "top" },
    { name: "Figma check", kind: "check", detail: "Tokens, variables and components: is everything there?", col: 1, row: "top" },
    { name: "An issue in GitHub", kind: "tool", detail: "Tells the designers what Figma needs, like missing tokens", tools: ["GitHub"], col: 1, row: "bottom" },
    { name: "Designers fix Figma", kind: "person", detail: "The build waits until they do", tools: ["Figma"], col: 0, row: "bottom" },
    { name: "The right prompt", kind: "agent", as: "Skill", detail: "A corrective, token corrective, build, probe or extraction, written on the go", col: 2, row: "bottom" },
  ],
  lines: [
    { from: 0, to: 1, kind: "auto" },
    { from: 1, to: 2, kind: "auto", label: "Not ready" },
    { from: 2, to: 3, kind: "handoff" },
    { from: 3, to: 0, kind: "handoff" },
    { from: 1, to: 4, kind: "auto", label: "Ready" },
  ],
  caption: "The build waits until Figma is right.",
};

export const fixLoop: DiagramSpec = {
  name: "fix",
  title: "When a check fails",
  cols: 3,
  steps: [
    { name: "Build", kind: "agent", detail: "Then check again", col: 0, row: "top" },
    { name: "Checks", kind: "check", detail: "Visual regression, pixel-diff or token checks", col: 1, row: "top" },
    { name: "Find why", kind: "agent", detail: "Against its own rules and instructions, Figma and the code", col: 1, row: "bottom" },
    { name: "Write a corrective", kind: "agent", detail: "Rewritten from what it found", col: 0, row: "bottom" },
    { name: "Approval", kind: "person", detail: "In Slack, by the person who asked", tools: ["Slack"], col: 2, row: "bottom" },
  ],
  lines: [
    { from: 0, to: 1, kind: "auto" },
    { from: 1, to: 2, kind: "auto", label: "Fails" },
    { from: 2, to: 3, kind: "auto" },
    { from: 3, to: 0, kind: "auto" },
    { from: 1, to: 4, kind: "handoff", label: "100%" },
  ],
  caption: "Round again, until 100% on every level.",
};

export const agentLoop: DiagramSpec = {
  name: "loop",
  title: "The agent loop",
  cols: 4,
  frame: "One repo, connected through MCP",
  steps: [
    { name: "The task queue", kind: "tool", detail: "Slack requests become Linear tickets every hour", tools: ["Linear", "Slack"], col: 0, row: "top" },
    {
      name: "The brain",
      kind: "agent",
      detail: "Claude follows the instructions: accessibility, performance, speed and the rules of best-in-class building and design",
      tools: ["Figma", "Webflow", "Ship Studio"],
      col: 1,
      row: "bottom",
    },
    {
      name: "The memory",
      kind: "tool",
      detail: "Every request, prompt, issue and fix, and who made it, so a repeating issue can be traced. Linked to other teams’ repos",
      tools: ["GitHub"],
      col: 2,
      row: "bottom",
    },
    { name: "Status", kind: "made", focal: true, detail: "Synced back to Linear and Slack: who did what, when, and what’s next", col: 3, row: "top" },
  ],
  lines: [
    { from: 0, to: 1, kind: "auto", turn: "down", label: "Tasks" },
    { from: 1, to: 2, kind: "auto" },
    { from: 2, to: 3, kind: "auto" },
    { from: 3, to: 0, kind: "auto" },
  ],
  caption: "The more the team works in it, the more it knows.",
};

/** The style guide's sample: every shape, both lines, a tag and a repeat, in five steps. */
export const sample: DiagramSpec = {
  name: "sample",
  title: "Five shapes, two lines",
  cols: 5,
  lanes: { top: "People", bottom: "Agents" },
  steps: [
    { name: "Ask", kind: "person", detail: "Someone asks for a change", tools: ["Slack"], col: 0, row: "top" },
    { name: "Queue", kind: "tool", detail: "Holds the work until it is picked up", tools: ["Linear"], col: 1, row: "bottom" },
    { name: "Build", kind: "agent", detail: "A skill does the work", col: 2, row: "bottom" },
    { name: "Check", kind: "check", repeats: true, detail: "Runs again until it passes", col: 3, row: "bottom" },
    { name: "Release", kind: "made", focal: true, detail: "The outcome, in mint", col: 4, row: "bottom" },
  ],
  lines: [
    { from: 0, to: 1, kind: "handoff", label: "Handoff" },
    { from: 1, to: 2, kind: "auto" },
    { from: 2, to: 3, kind: "auto" },
    { from: 3, to: 4, kind: "auto" },
  ],
};
