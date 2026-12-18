import { describe, expect, it } from "vitest";
import { checkRules, joins, labelBox, layout, minBoxWidth, route, tone, type DiagramSpec, type Line, type Step } from "@/lib/diagram";
import { agentLoop, booking, figmaLoop, fixLoop, pipeline, sample } from "@/content/diagrams";

const box = (lane: number, x: number, w = 120, extra: Partial<Step> = {}): Step => ({ name: `b${lane}-${x}`, kind: "agent", lane, x, w, ...extra });
const spec = (steps: Step[], lines: Line[] = [], extra: Partial<DiagramSpec> = {}): DiagramSpec => ({
  name: "t",
  title: "T",
  lanes: ["One", "Two", "Three"],
  steps,
  lines,
  ...extra,
});
const orthogonal = (pts: [number, number][]) => pts.slice(1).every(([x, y], i) => x === pts[i][0] || y === pts[i][1]);

describe("tone", () => {
  it("marks a box by who acts: white for a step, grey for a person, the focus, and the main colour for the outcome", () => {
    expect(tone(box(0, 108))).toBe("step");
    expect(tone(box(0, 108, 120, { kind: "person" }))).toBe("person");
    expect(tone(box(0, 108, 120, { kind: "tool", focal: true }))).toBe("focus");
    expect(tone(box(0, 108, 120, { kind: "made", focal: true }))).toBe("outcome");
    expect(tone(box(0, 108, 120, { kind: "made" }))).toBe("step");
  });
});

describe("layout", () => {
  it("makes a lane its tallest box plus 24px above and below, and centres each box in its lane", () => {
    // A box is 60px, its 20px title bar and 20px for each line of words past the first.
    const L = layout(spec([box(0, 108), box(1, 108, 300, { sub: ["one", "two"] }), box(2, 108)]));
    expect(L.lanes).toEqual([
      { y: 0, h: 128 },
      { y: 128, h: 148 },
      { y: 276, h: 128 },
    ]);
    expect(L.boxes.map((b) => [b.y, b.h])).toEqual([
      [24, 80],
      [152, 100],
      [300, 80],
    ]);
    expect(L.height).toBe(404);
  });

  it("gives every box its 20px title bar, holding its tools or none", () => {
    // Every box is a small window: its title bar takes the place the tag row had only when a box had tags.
    for (const steps of [[box(0, 108, 120, { tools: ["Slack"] }), box(1, 108)], [box(0, 108), box(1, 108)]]) {
      const L = layout(spec(steps));
      expect(L.boxes.map((b) => b.h)).toEqual([80, 80]);
      expect(L.lanes[0].h).toBe(128);
    }
  });

  it("is 960px wide with lanes, its lane names in a 96px column; without lanes it is as wide as its boxes", () => {
    const withLanes = layout(spec([box(0, 108)]));
    expect([withLanes.width, withLanes.label]).toEqual([960, 96]);
    const bare = layout(spec([box(0, 0, 120), box(1, 160, 200)], [], { lanes: undefined }));
    expect([bare.width, bare.label, bare.lanes.length]).toEqual([360, 0, 2]);
  });
});

describe("route", () => {
  const steps = [box(0, 108), box(1, 108, 588), box(2, 108), box(2, 288), box(0, 656, 140), box(2, 804, 140)];
  const s = spec(steps);
  const L = layout(s);

  it("runs straight down where two boxes share width, from one edge to 2px short of the other", () => {
    const r = route(s, { from: 0, to: 1 });
    expect(r.points).toEqual([
      [168, 104],
      [168, 150],
    ]);
    expect(r.ends.map((e) => e.side)).toEqual(["bottom", "top"]);
  });

  it("meets the boxes where `x` pins it", () => {
    expect(route(s, { from: 1, to: 2, x: 148 }).points).toEqual([
      [148, 232],
      [148, 278],
    ]);
  });

  it("runs straight along a lane from side to side", () => {
    const r = route(s, { from: 2, to: 3 });
    expect(r.points).toEqual([
      [228, 320],
      [286, 320],
    ]);
    expect(r.ends.map((e) => e.side)).toEqual(["right", "left"]);
  });

  it("turns once, across first by default, into the target's top", () => {
    const r = route(s, { from: 4, to: 5 });
    expect(r.points).toEqual([
      [796, 64],
      [874, 64],
      [874, 278],
    ]);
    expect(orthogonal(r.points)).toBe(true);
  });

  it("turns down first when asked, into the target's side", () => {
    const r = route(s, { from: 3, to: 4, turn: "down" });
    expect(r.points).toEqual([
      [348, 280],
      [348, 64],
      [654, 64],
    ]);
    expect(r.ends.map((e) => e.side)).toEqual(["top", "left"]);
    expect(L.boxes[4].x).toBe(656);
  });

  it("draws rounded corners and arrowheads as paths, one at each end when the line goes both ways", () => {
    const r = route(s, { from: 4, to: 5 });
    expect(r.d).toMatch(/^M[\d. -]+L[\d. -]+Q/);
    expect(r.heads).toHaveLength(1);
    expect(r.heads[0]).toMatch(/^M.*Z$/);
    expect(route(s, { from: 2, to: 3, both: true }).heads).toHaveLength(2);
    expect(r.d + r.heads.join("")).not.toMatch(/url\(#/);
  });
});

describe("labelBox", () => {
  const s = spec([box(0, 108), box(1, 108, 588), box(2, 108), box(2, 288)]);

  it("sits 8px beside a vertical line, centred on the gap it crosses", () => {
    const r = labelBox(s, { from: 0, to: 1, label: "EVERY HOUR" })!;
    expect(r.x).toBe(176);
    expect(r.y + r.h / 2).toBe(128);
    expect(labelBox(s, { from: 0, to: 1, label: "EVERY HOUR", side: "left" })!.x + labelBox(s, { from: 0, to: 1, label: "EVERY HOUR", side: "left" })!.w).toBe(160);
  });

  it("sits 8px above a line along a lane, centred on it", () => {
    const r = labelBox(s, { from: 2, to: 3, label: "READY" })!;
    expect(r.y + r.h).toBe(312);
    expect(r.x + r.w / 2).toBe(258);
  });

  it("is wider for every tag it carries", () => {
    const plain = labelBox(s, { from: 0, to: 1, label: "EVERY HOUR" })!;
    const tagged = labelBox(s, { from: 0, to: 1, label: "EVERY HOUR", tools: ["Linear"] })!;
    expect(tagged.w).toBeGreaterThan(plain.w + 40);
  });
});

describe("checkRules", () => {
  it("passes a small, tidy diagram", () => {
    expect(checkRules(spec([box(0, 108, 120, { kind: "person" }), box(1, 108)], [{ from: 0, to: 1, label: "EVERY HOUR" }]))).toEqual([]);
  });

  it("keeps a diagram to nine boxes, twelve lines and two highlights", () => {
    expect(checkRules(spec(Array.from({ length: 10 }, (_, i) => box(i % 3, 108 + (i % 2) * 200))))).toContain("more than nine boxes");
    const lines = Array.from({ length: 13 }, () => ({ from: 0, to: 1 }));
    expect(checkRules(spec([box(0, 108), box(1, 108)], lines))).toContain("more than twelve lines");
    const lit = [0, 1, 2].map((l) => box(l, 108, 120, { focal: true }));
    expect(checkRules(spec(lit))).toContain("more than two highlights");
  });

  it("keeps boxes on the 4px grid, inside the board and apart", () => {
    expect(checkRules(spec([box(0, 110)]))).toContain("b0-110 is off the 4px grid");
    expect(checkRules(spec([box(0, 900)]))).toContain("b0-900 runs past the board");
    expect(checkRules(spec([box(0, 40)]))).toContain("b0-40 sits in the lane names");
    expect(checkRules(spec([box(0, 108), box(0, 248)]))).toContain("b0-108 and b0-248 are closer than 32px");
  });

  it("never runs a line behind a box it does not join", () => {
    const steps = [box(2, 108), box(2, 268), box(2, 428)];
    expect(checkRules(spec(steps, [{ from: 0, to: 2 }]))).toContain("the line from b2-108 to b2-428 runs behind b2-268");
  });

  it("keeps the lines on one edge of a box 12px apart", () => {
    const steps = [box(1, 108, 400), box(2, 108), box(0, 108)];
    const problems = checkRules(spec(steps, [{ from: 1, to: 0, x: 160 }, { from: 0, to: 1, x: 168 }]));
    expect(problems).toContain("two lines meet the top of b2-108 closer than 12px");
  });

  it("keeps labels short, clear of every box and of every other line", () => {
    const steps = [box(0, 108), box(1, 108, 588), box(0, 300)];
    expect(checkRules(spec(steps, [{ from: 0, to: 1, label: "A LABEL FAR TOO LONG" }]))).toContain("label A LABEL FAR TOO LONG is over 14 characters");
    expect(checkRules(spec(steps, [{ from: 0, to: 1, label: "EVERY HOUR", tools: ["Linear", "Slack", "GitHub"] }, { from: 1, to: 2 }]))).toContain(
      "label EVERY HOUR covers the line from b1-108 to b0-300",
    );
  });
});

describe("minBoxWidth", () => {
  const box = (s: Partial<Step>): Step => ({ name: "", kind: "agent", lane: 0, x: 0, w: 0, ...s });

  it("is the name's width in JetBrains Mono at 13px (0.6em a letter) plus 12px of padding a side", () => {
    // 6 letters × 7.8px = 46.8px, rounded up to 47, plus 24.
    expect(minBoxWidth(box({ name: "Checks" }))).toBe(71);
  });

  it("is sized by the sub line at 12px when it is wider than the name", () => {
    // 25 letters × 7.2px = 180px, plus 24.
    expect(minBoxWidth(box({ name: "Ask", sub: "from the person who asked" }))).toBe(204);
  });

  it("takes the wider of two sub lines", () => {
    // "the longer second line" is 22 letters × 7.2px = 158.4px, rounded up to 159, plus 24.
    expect(minBoxWidth(box({ name: "Ask", sub: ["short", "the longer second line"] }))).toBe(183);
  });
});

describe("the site's diagrams", () => {
  for (const d of [pipeline, figmaLoop, fixLoop, agentLoop, sample, booking]) {
    it(`${d.name} keeps every rule of the language`, () => {
      expect(checkRules(d)).toEqual([]);
    });

    it(`${d.name}: every box is at least as wide as its words in JetBrains Mono`, () => {
      const narrow = d.steps.filter((s) => s.w < minBoxWidth(s)).map((s) => `${s.name}: ${s.w} < ${minBoxWidth(s)}`);
      expect(narrow).toEqual([]);
    });
  }

  it("draw the main flow in nine boxes and three lanes, with the memory in focus and the library release as the outcome", () => {
    expect(pipeline.steps.map((s) => s.name)).toEqual([
      "Request",
      "The memory",
      "Figma check",
      "Designers fix Figma",
      "The right prompt",
      "Build",
      "Checks",
      "Approval",
      "Library release",
    ]);
    expect(pipeline.lanes).toEqual(["People", "GitHub\nthe memory", "Skills and agents"]);
    expect(pipeline.steps.filter((s) => s.focal).map((s) => [s.name, tone(s)])).toEqual([
      ["The memory", "focus"],
      ["Library release", "outcome"],
    ]);
    expect(pipeline.lines).toHaveLength(11);
  });

  it("record every request, prompt, issue and fix in GitHub first, and send designers back to fix Figma", () => {
    const memory = pipeline.steps[1];
    expect(memory.detail).toMatch(/every request, prompt, issue and fix/i);
    expect(memory.detail).toMatch(/who did what/);
    expect(memory.detail).toMatch(/other teams/);
    const label = (from: string, to: string) =>
      pipeline.lines.find((l) => pipeline.steps[l.from].name === from && pipeline.steps[l.to].name === to)?.label;
    expect(label("Figma check", "The memory")).toBe("ISSUE RAISED");
    expect(label("The memory", "Designers fix Figma")).toBe("WHAT TO FIX");
    expect(label("Designers fix Figma", "The memory")).toBe("FIXED");
    expect(label("Request", "The memory")).toBe("EVERY HOUR");
    expect(pipeline.lines.filter((l) => l.kind === "logged").map((l) => pipeline.steps[l.from].name)).toEqual(["The right prompt"]);
    expect(pipeline.steps[4].detail).toMatch(/token corrective.*build.*probe.*extraction/i);
  });

  it("send each Slack request to Linear every hour, so Linear is named in the main flow", () => {
    const request = pipeline.steps[0];
    expect(request.tools).toEqual(["Slack", "Linear"]);
    expect(request.detail).toMatch(/Linear/);
  });

  it("end every full sentence a phone reads on a whole word, never on a possessive", () => {
    for (const d of [pipeline, figmaLoop, fixLoop, agentLoop, sample, booking]) {
      for (const s of d.steps) expect(s.detail ?? "", `${d.name}: ${s.name}`).not.toMatch(/[’']s\s*$/);
    }
  });

  it("keep the wait for Figma as its own loop: an issue in GitHub, the designers fix it, then the right prompt", () => {
    expect(figmaLoop.title).toBe("When Figma isn't ready");
    expect(figmaLoop.steps.map((s) => [s.name, s.kind])).toEqual([
      ["Figma link", "agent"],
      ["Figma check", "check"],
      ["An issue in GitHub", "tool"],
      ["Designers fix Figma", "person"],
      ["The right prompt", "agent"],
    ]);
  });

  it("make GitHub the memory that records who did what and links other teams' repos, and the brain follow the instructions", () => {
    const memory = agentLoop.steps.find((s) => s.name === "The memory")!;
    expect(memory.detail).toMatch(/who made it/);
    expect(memory.detail).toMatch(/other teams/);
    expect(agentLoop.steps.find((s) => s.name === "The brain")!.detail).toMatch(/accessibility, performance, speed/);
    expect(agentLoop.caption).toBe("The more the team works in it, the more it knows.");
  });

  it("draw where the money and the nights go in the booking engine's own words", () => {
    const words = booking.steps.map((s) => [s.name, s.sub, s.detail].flat().join(" ")).join(" | ");
    for (const w of ["Stripe", "Airbnb", "Booking.com", "a commission set per stay", "can book and pay", "Never double-booked"]) expect(words).toContain(w);
    expect(words).not.toMatch(/sold|clients|%|QloApps/i);
    expect(booking.lines.filter((l) => l.both)).toHaveLength(1);
  });

  it("join steps in the stacked layout by the line between them, or not at all", () => {
    expect(joins(pipeline)).toEqual([undefined, "flow", "flow", "none", "none", "flow", "flow", "flow", "flow"]);
    expect(joins(fixLoop)[4]).toBe("none");
  });
});
