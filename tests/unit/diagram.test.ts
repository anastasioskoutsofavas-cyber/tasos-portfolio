import { describe, expect, it } from "vitest";
import { checkRules, geometry, joins, labelOffset, route, type DiagramSpec, type Step } from "@/lib/diagram";
import { agentLoop, figmaLoop, fixLoop, pipeline, sample } from "@/content/diagrams";

const step = (col: number, row: Step["row"], kind: Step["kind"] = "agent"): Step => ({ name: `s${col}${row}`, kind, col, row });
const spec = (steps: Step[], lines: DiagramSpec["lines"], extra: Partial<DiagramSpec> = {}): DiagramSpec => ({
  name: "t",
  title: "T",
  cols: 4,
  steps,
  lines,
  ...extra,
});
const orthogonal = (pts: [number, number][]) => pts.slice(1).every(([x, y], i) => x === pts[i][0] || y === pts[i][1]);

describe("geometry", () => {
  it("splits the 960px board into the lane column and equal columns, centring markers in the band", () => {
    const g = geometry(spec([], [], { cols: 6, lanes: { top: "People", bottom: "Skills and agents" } }));
    expect(g.inner).toBe(960);
    expect(g.cw).toBe(144);
    expect([0, 1, 5].map(g.x)).toEqual([112, 256, 832]);
    expect([g.y("top"), g.y("bottom")]).toEqual([16, 96]);
  });

  it("takes the frame's padding and border out of a framed board", () => {
    const g = geometry(spec([], [], { frame: "One repo" }));
    expect(g.inner).toBe(928);
    expect(g.cw).toBe(232);
  });
});

describe("route", () => {
  const g = geometry(spec([], []));

  it("runs straight along a row, from the side of one marker to 2px short of the next", () => {
    const r = route(step(0, "bottom"), step(2, "bottom"), g);
    expect(r.points).toEqual([[32, 96], [478, 96]]);
    expect(r.tip).toBe("right");
  });

  it("goes across first, then turns into the target from above", () => {
    const r = route(step(0, "top"), step(1, "bottom"), g, "across");
    expect(r.points).toEqual([[32, 16], [256, 16], [256, 78]]);
    expect(orthogonal(r.points)).toBe(true);
    expect(r.tip).toBe("down");
    expect(r.labelCol).toBe(1);
  });

  it("goes down (or up) first when asked, then into the target's side", () => {
    const r = route(step(2, "bottom"), step(3, "top"), g, "down");
    expect(r.points).toEqual([[496, 80], [496, 16], [718, 16]]);
    expect(r.labelCol).toBe(2);
  });

  it("draws rounded corners and an arrowhead as paths, never a marker id", () => {
    const r = route(step(0, "top"), step(1, "bottom"), g, "across");
    expect(r.d).toMatch(/^M[\d. -]+L[\d. -]+Q/);
    expect(r.head).toMatch(/^M.*Z$/);
    expect(r.d + r.head).not.toMatch(/url\(#/);
  });
});

describe("checkRules", () => {
  it("passes a small, tidy diagram", () => {
    expect(checkRules(spec([step(0, "top", "person"), step(1, "bottom")], [{ from: 0, to: 1, kind: "handoff", label: "Every hour" }]))).toEqual([]);
  });

  it("keeps a diagram to nine steps", () => {
    const steps = Array.from({ length: 10 }, (_, i) => step(i % 4, i % 2 ? "top" : "bottom"));
    expect(checkRules(spec(steps, []))).toContain("more than nine steps");
  });

  it("puts mint only on what it makes, and on two things at most", () => {
    expect(checkRules(spec([{ ...step(0, "top"), focal: true }], []))).toContain("mint on s0top, which is not an outcome");
    const made = [0, 1, 2].map((c) => ({ ...step(c, "top", "made"), focal: true }));
    expect(checkRules(spec(made, []))).toContain("mint on more than two things");
  });

  it("keeps line labels to 14 characters, beside a vertical part of the line", () => {
    const steps = [step(0, "bottom"), step(1, "bottom"), step(2, "top")];
    expect(checkRules(spec(steps, [{ from: 0, to: 1, kind: "auto", label: "x" }]))).toContain("label x is on a line with no vertical part");
    expect(checkRules(spec(steps, [{ from: 1, to: 2, kind: "auto", label: "a label far too long" }]))).toContain(
      "label a label far too long is over 14 characters",
    );
  });

  it("never lets two lines meet one side of a marker", () => {
    const steps = [step(0, "bottom"), step(1, "bottom"), step(1, "top")];
    const problems = checkRules(spec(steps, [{ from: 0, to: 1, kind: "auto" }, { from: 2, to: 0, kind: "auto", turn: "down" }]));
    expect(problems.some((p) => p.startsWith("two lines meet"))).toBe(true);
  });

  it("never runs a line behind a marker it does not join", () => {
    const steps = [step(0, "bottom"), step(1, "bottom"), step(2, "bottom")];
    expect(checkRules(spec(steps, [{ from: 0, to: 2, kind: "auto" }]))).toContain("a line from s0bottom to s2bottom runs behind s1bottom");
  });
});

describe("the AI Code Components diagrams", () => {
  for (const d of [pipeline, figmaLoop, fixLoop, agentLoop, sample]) {
    it(`${d.name} keeps every rule of the language`, () => {
      expect(checkRules(d)).toEqual([]);
    });
  }

  it("draw the pipeline in eight steps, two lanes, with the library release as the one outcome", () => {
    expect(pipeline.steps.map((s) => s.name)).toEqual([
      "Request",
      "The memory",
      "Figma check",
      "The right prompt",
      "Build",
      "Checks",
      "Approval",
      "Library release",
    ]);
    expect(pipeline.lanes).toEqual({ top: "People", bottom: "Skills and agents" });
    expect(pipeline.steps.filter((s) => s.focal).map((s) => s.name)).toEqual(["Library release"]);
  });

  it("record every request and prompt in GitHub first, and check Figma until it is ready", () => {
    expect(pipeline.steps[1]).toMatchObject({ kind: "tool", tools: ["GitHub"] });
    expect(pipeline.steps[1].detail).toMatch(/every request and prompt/i);
    expect(pipeline.steps[2]).toMatchObject({ kind: "check", repeats: true });
    expect(pipeline.steps[3].detail).toMatch(/token corrective.*build.*probe.*extraction/i);
  });

  it("draw the wait for Figma as its own loop: an issue in GitHub, the designers fix it, then the right prompt", () => {
    expect(figmaLoop.title).toBe("When Figma isn't ready");
    expect(figmaLoop.steps.map((s) => [s.name, s.kind])).toEqual([
      ["Figma link", "agent"],
      ["Figma check", "check"],
      ["An issue in GitHub", "tool"],
      ["Designers fix Figma", "person"],
      ["The right prompt", "agent"],
    ]);
    expect(figmaLoop.lines.filter((l) => l.kind === "handoff").map((l) => `${l.from}-${l.to}`)).toEqual(["2-3", "3-0"]);
  });

  it("make GitHub the memory that records who did what and links other teams' repos, and the brain follow the instructions", () => {
    const memory = agentLoop.steps.find((s) => s.name === "The memory")!;
    expect(memory.detail).toMatch(/who made it/);
    expect(memory.detail).toMatch(/other teams/);
    expect(agentLoop.steps.find((s) => s.name === "The brain")!.detail).toMatch(/accessibility, performance, speed/);
    expect(agentLoop.caption).toBe("The more the team works in it, the more it knows.");
  });

  it("join steps in the stacked layout by the line between them, or not at all", () => {
    expect(joins(pipeline)).toEqual([undefined, "handoff", "auto", "auto", "auto", "auto", "handoff", "auto"]);
    expect(joins(fixLoop)[4]).toBe("none");
  });

  it("place a label in the column of its line's vertical part, measured from its step's column", () => {
    const g = geometry(pipeline);
    const toApproval = pipeline.lines.find((l) => l.to === 6)!;
    expect(labelOffset(pipeline, toApproval, g)).toBe(-144 + 28);
  });
});
