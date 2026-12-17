# AI Code Components: GitHub as the memory, and the wait for Figma

**Why.** The owner pointed out the flow left out GitHub, where everything is recorded first, and the step where the
build waits for designers to fix Figma. The case study must say how the agents know what to do. Approved in chat on
2026-12-17 ("yes fix all of the above"), to ship straight away because applications are out.

**What changes**
- Pipeline, 8 steps: Request → (every hour, Linear) → The memory (GitHub: every request and prompt lands here first)
  → Figma check (repeats until the design is ready) → The right prompt (written on the go: corrective, token
  corrective, build, probe, extraction) → Build → Checks → Approval → Library release.
- A new loop, "When Figma isn't ready", drawn like "When a check fails" and placed before it: Figma link → Figma check
  → (not ready) an issue in GitHub → designers fix Figma → back to the Figma link; (ready) the right prompt.
  Caption: the build waits until Figma is right.
- Agent loop: the memory records every request, prompt and fix and who made it, and links other teams' repos; the
  brain follows the instructions (accessibility, performance, speed, best-in-class building and design). Caption: the
  more the team works in it, the more it knows.
- Text: GitHub as the memory and pool of knowledge; how it knows what to do (organises, directs, consults, delivers);
  the right prompt per job. Skills row adds Token corrective and Extraction.

**Approaches.** The wait loop inside the main flow would need a fourth side on the Figma check and crossing lines, so
it is its own loop, like the fix loop. GitHub as a frame around the pipeline was too quiet for "everything lands here
first", so it is a step.

**Constraints kept.** Words and drawings only, placeholder content, no client name. The plugins' wording stays
"through Linear and GitHub"; the issues in GitHub described here belong to the method.
