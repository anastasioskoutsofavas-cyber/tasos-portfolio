import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const dir = new URL("../../src/components/drawings/", import.meta.url);
const files = () => (existsSync(dir) ? readdirSync(dir).filter((f) => /\.(css|tsx)$/.test(f)) : []);
const colourLiteral = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;

describe("drawings", () => {
  it("exist as the drawings, the diagram engine and their two stylesheets", () => {
    expect(files().sort()).toEqual(
      [
        "AgentLoop.tsx",
        "Diagram.tsx",
        "IssueCard.tsx",
        "MoneyFlow.tsx",
        "PipelineStrip.tsx",
        "PluginPanel.tsx",
        "SkillsTerminal.tsx",
        "diagram.module.css",
        "drawings.module.css",
      ].sort(),
    );
  });

  it("use brand colours only, through the colour tokens", () => {
    for (const f of files()) {
      const text = readFileSync(new URL(f, dir), "utf8");
      expect(text, f).not.toMatch(colourLiteral);
    }
    for (const sheet of ["drawings.module.css", "diagram.module.css"]) {
      expect(readFileSync(new URL(sheet, dir), "utf8"), sheet).toMatch(/var\(--color-blue\)/);
    }
  });

  it("name no client", () => {
    for (const f of files()) expect(readFileSync(new URL(f, dir), "utf8"), f).not.toMatch(/\bvoy\b/i);
  });

  it("describe the plugins only in the owner's words: through Linear and GitHub, never a pull request or GitHub issue", () => {
    for (const f of ["PluginPanel.tsx", "IssueCard.tsx"]) {
      const text = readFileSync(new URL(f, dir), "utf8");
      expect(text, f).not.toMatch(/pull request|GitHub issue/i);
    }
    expect(readFileSync(new URL("PluginPanel.tsx", dir), "utf8")).toMatch(/through Linear and GitHub/);
  });

  it("show the terminal as separate skills, saying only what the owner said", () => {
    const text = readFileSync(new URL("SkillsTerminal.tsx", dir), "utf8");
    expect(text).not.toMatch(/sent to the designer/);
    expect(text).toMatch(/corrective brief written/);
    expect(text).toMatch(/\$ corrective /);
    expect(text).toMatch(/\$ build /);
  });
});
