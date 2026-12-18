/**
 * The site's diagrams, as data, in the owner's words. The AI Code Components ones hold placeholder content
 * only: no client name, no screens. Every box is at least minBoxWidth wide: its name (13px) and sub-lines (12px)
 * in JetBrains Mono, at 0.6em a letter, with 12px of padding a side; boxes with tags are wider, for the tag row.
 * The drawings in src/components/drawings render these; tests check them against the rules in src/lib/diagram.ts.
 */
import type { DiagramSpec } from "@/lib/diagram";

export const pipeline: DiagramSpec = {
  name: "pipeline",
  title: "From a Slack request to a library release",
  lanes: ["People", "GitHub\nthe memory", "Skills and agents"],
  logged: "Logged to the memory",
  steps: [
    {
      name: "Request",
      kind: "person",
      sub: "one Figma link",
      detail: "Designers and marketers ask in Slack, with a Figma link. Every hour, each ask becomes a Linear ticket",
      tools: ["Slack", "Linear"],
      lane: 0,
      x: 108,
      w: 148,
    },
    {
      name: "The memory",
      kind: "tool",
      focal: true,
      sub: ["every request, prompt, issue and fix", "who did what, linked to other teams’ repos"],
      detail: "Every request, prompt, issue and fix lands here first, in GitHub, with who did what. Linked to other teams’ repos",
      lane: 1,
      x: 108,
      w: 588,
    },
    {
      name: "Figma check",
      kind: "check",
      sub: ["is Figma", "ready?"],
      detail: "Is the design ready? If not, it raises an issue, the designers fix Figma and the build waits",
      tools: ["Figma"],
      lane: 2,
      x: 108,
      w: 112,
    },
    {
      name: "Designers fix Figma",
      kind: "person",
      sub: "the build waits",
      detail: "Told what Figma needs, like missing tokens. The build waits until they fix it",
      tools: ["Figma"],
      lane: 0,
      x: 368,
      w: 176,
    },
    {
      name: "The right prompt",
      kind: "agent",
      as: "Skill",
      sub: "written on the go",
      detail: "Written on the go: a corrective, token corrective, build, probe or extraction",
      lane: 2,
      x: 276,
      w: 152,
    },
    {
      name: "Build",
      kind: "agent",
      as: "Skill",
      sub: "from tokens",
      detail: "Webflow, React, Next.js or Astro, from tokens and atomic, slot-based components",
      tools: ["Webflow", "Ship Studio"],
      lane: 2,
      x: 460,
      w: 188,
    },
    { name: "Checks", kind: "check", sub: "until 100%", detail: "Visual regression, pixel-diff and token checks, until 100%", lane: 2, x: 680, w: 96 },
    { name: "Approval", kind: "person", sub: "by whoever asked", detail: "In Slack, by the person who asked", tools: ["Slack"], lane: 0, x: 656, w: 140 },
    { name: "Library release", kind: "made", focal: true, sub: "with a how-to doc", detail: "Tested components, with a how-to doc", lane: 2, x: 808, w: 148 },
  ],
  lines: [
    { from: 0, to: 1, label: "EVERY HOUR" },
    { from: 1, to: 2, x: 148 },
    { from: 2, to: 1, x: 192, label: "ISSUE RAISED" },
    { from: 1, to: 3, x: 424, label: "WHAT TO FIX", side: "left" },
    { from: 3, to: 1, x: 476, label: "FIXED" },
    { from: 2, to: 4, label: "READY" },
    { from: 4, to: 1, kind: "logged", label: "LOGGED" },
    { from: 4, to: 5 },
    { from: 5, to: 6 },
    { from: 6, to: 7, label: "100%" },
    { from: 7, to: 8 },
  ],
};

export const figmaLoop: DiagramSpec = {
  name: "figma",
  title: "When Figma isn't ready",
  steps: [
    { name: "Figma link", kind: "agent", as: "Skill", sub: "a skill reads it", detail: "A skill reads the design", tools: ["Figma"], lane: 0, x: 0, w: 176 },
    { name: "Figma check", kind: "check", sub: "is everything there?", detail: "Tokens, variables and components: is everything there?", lane: 0, x: 224, w: 168 },
    {
      name: "An issue in GitHub",
      kind: "tool",
      sub: "what Figma needs",
      detail: "Tells the designers what Figma needs, like missing tokens",
      tools: ["GitHub"],
      lane: 1,
      x: 224,
      w: 168,
    },
    { name: "Designers fix Figma", kind: "person", sub: "the build waits", detail: "The build waits until they do", tools: ["Figma"], lane: 1, x: 0, w: 176 },
    {
      name: "The right prompt",
      kind: "agent",
      as: "Skill",
      sub: "written on the go",
      detail: "A corrective, token corrective, build, probe or extraction, written on the go",
      lane: 0,
      x: 448,
      w: 152,
    },
  ],
  lines: [
    { from: 0, to: 1 },
    { from: 1, to: 2, label: "NOT READY" },
    { from: 2, to: 3 },
    { from: 3, to: 0 },
    { from: 1, to: 4, label: "READY" },
  ],
  caption: "The build waits until Figma is right.",
};

export const fixLoop: DiagramSpec = {
  name: "fix",
  title: "When a check fails",
  steps: [
    { name: "Build", kind: "agent", sub: "then check again", detail: "Builds, then checks again", lane: 0, x: 0, w: 168 },
    { name: "Checks", kind: "check", sub: "visual, pixel-diff, tokens", detail: "Visual regression, pixel-diff or token checks", lane: 0, x: 216, w: 212 },
    { name: "Find why", kind: "agent", sub: "against the rules", detail: "Against its own rules and instructions, Figma and the code", lane: 1, x: 216, w: 212 },
    { name: "Write a corrective", kind: "agent", sub: "from what it found", detail: "Rewritten from what it found", lane: 1, x: 0, w: 168 },
    { name: "Approval", kind: "person", sub: "by whoever asked", detail: "In Slack, by the person who asked", tools: ["Slack"], lane: 0, x: 484, w: 140 },
  ],
  lines: [
    { from: 0, to: 1 },
    { from: 1, to: 2, label: "FAILS" },
    { from: 2, to: 3 },
    { from: 3, to: 0 },
    { from: 1, to: 4, label: "100%" },
  ],
  caption: "Round again, until 100% on every level.",
};

export const agentLoop: DiagramSpec = {
  name: "loop",
  title: "The agent loop",
  frame: "One repo, connected through MCP",
  steps: [
    {
      name: "The task queue",
      kind: "tool",
      sub: "Slack to Linear, every hour",
      detail: "Slack requests become Linear tickets every hour",
      tools: ["Linear", "Slack"],
      lane: 0,
      x: 0,
      w: 248,
    },
    {
      name: "The brain",
      kind: "agent",
      sub: "follows the instructions",
      detail: "Claude follows the instructions: accessibility, performance, speed and the rules of best-in-class building and design",
      tools: ["Figma", "Webflow", "Ship Studio"],
      lane: 1,
      x: 0,
      w: 248,
    },
    {
      name: "The memory",
      kind: "tool",
      focal: true,
      sub: "every request, prompt, issue and fix",
      detail: "Every request, prompt, issue and fix, and who made it, so a repeating issue can be traced. Linked to other teams’ repos",
      tools: ["GitHub"],
      lane: 1,
      x: 344,
      w: 284,
    },
    {
      name: "Status",
      kind: "made",
      focal: true,
      sub: "synced to Linear and Slack",
      detail: "Synced back to Linear and Slack: who did what, when, and what’s next",
      lane: 0,
      x: 344,
      w: 284,
    },
  ],
  lines: [
    { from: 0, to: 1, label: "TASKS" },
    { from: 1, to: 2 },
    { from: 2, to: 3 },
    { from: 3, to: 0 },
  ],
  caption: "The more the team works in it, the more it knows.",
};

/** The style guide's sample: every kind of box, both lines, a tag and labels, in five steps. */
export const sample: DiagramSpec = {
  name: "sample",
  title: "Boxes, lanes and two lines",
  lanes: ["People", "The memory", "Agents"],
  logged: "Logged",
  steps: [
    { name: "Ask", kind: "person", sub: "asks for a change", detail: "Someone asks for a change", tools: ["Slack"], lane: 0, x: 108, w: 148 },
    { name: "The memory", kind: "tool", focal: true, sub: "everything recorded", detail: "Every request and every step is recorded here", tools: ["GitHub"], lane: 1, x: 108, w: 352 },
    { name: "Build", kind: "agent", sub: "does the work", detail: "A skill does the work", lane: 2, x: 108, w: 128 },
    { name: "Check", kind: "check", sub: "until it passes", detail: "Runs again until it passes", lane: 2, x: 268, w: 132 },
    { name: "Release", kind: "made", focal: true, sub: "the outcome", detail: "The outcome, in the main colour", lane: 2, x: 432, w: 128 },
  ],
  lines: [
    { from: 0, to: 1, label: "HANDOFF" },
    { from: 1, to: 2 },
    { from: 2, to: 3 },
    { from: 3, to: 4 },
    { from: 3, to: 1, kind: "logged", label: "LOGGED" },
  ],
};

/** The booking engine: where a guest's money and a stay's nights go. Wording rules in the case study apply. */
export const booking: DiagramSpec = {
  name: "money",
  title: "Where the money and the nights go",
  lanes: ["Payment", "Where it goes", "The nights"],
  steps: [
    { name: "The guest", kind: "person", sub: "can book and pay", detail: "Books on samothraki.com and pays on Stripe’s own page", lane: 0, x: 108, w: 140 },
    { name: "Stripe", kind: "tool", sub: "takes the payment", detail: "Takes the payment", lane: 0, x: 288, w: 320 },
    { name: "The host", kind: "person", sub: "the host’s share", detail: "Gets the host’s share, in the host’s own Stripe account", lane: 1, x: 304, w: 140 },
    { name: "samothraki.com", kind: "tool", sub: "a commission set per stay", detail: "Keeps a commission set per stay", lane: 1, x: 476, w: 204 },
    { name: "Airbnb and Booking.com", kind: "tool", sub: "kept in step", detail: "Their calendars and the stay’s are kept in step, both ways", lane: 2, x: 108, w: 196 },
    { name: "The stay’s calendar", kind: "tool", sub: "the nights the host closed", detail: "On samothraki.com, with the nights the host closed", lane: 2, x: 344, w: 212 },
    { name: "Never double-booked", kind: "made", focal: true, sub: "on every site", detail: "The same nights close on every site", lane: 2, x: 596, w: 180 },
  ],
  lines: [
    { from: 0, to: 1 },
    { from: 1, to: 2 },
    { from: 1, to: 3 },
    { from: 4, to: 5, both: true },
    { from: 5, to: 6 },
  ],
};
