# Groundwork — Handoff to Gemini 4 Neon

**Date:** 2026-12-08
**From:** MCode (minimax Code) — research + specification only, **no code was written**
**To:** Gemini 4 Neon (`gemini-4-neon`), acting as the builder inside the `executiveusa/groundwork` repo
**Build target model:** Gemini 4 Neon — 1M-token context, thinking levels `low | medium | high | xhigh`, paid tier only, $3.00/1M input, $15.00/1M output

---

## What this package is

A reverse-engineered specification of **cofounder.co** translated into a build brief for a
nonprofit / small-business oriented "AI business operating system", plus the runtime
architecture (ICM + Hermes Agent + Composio + Firecrawl), the ChatGPT-plugin packaging
target, the skill assets being handed over, the guardrails that make it safe for nonprofits,
and a bootstrap prompt written in Gemini 4 Neon's preferred prompt shape.

**Read these in order:**

| File | What it gives Gemini |
|---|---|
| `01-BRIEF.md` | The outcome, the end product, who it is for, success criteria, non-goals |
| `02-COFOUNDER-TEARDOWN.md` | What cofounder.co actually does, feature by feature, and what we copy vs. change |
| `03-ARCHITECTURE.md` | The ICM workspace, the Hermes runtime, the tool layer, the plugin packaging, the Instinct-parity surface |
| `04-SKILLS-MANIFEST.md` | Every skill asset handed over, where it plugs in, and the rules for using it |
| `05-GUARDRAILS-AND-ACCEPTANCE.md` | Approval gates, nonprofit verification rules, security, cost caps, definition of done |
| `06-GEMINI-BOOTSTRAP-PROMPT.md` | The literal prompt to paste into Gemini 4 Neon to start, plus how to prompt it afterwards |
| `07-OPEN-QUESTIONS.md` | Decisions only the owner can make; Gemini should proceed on stated defaults meanwhile |

## Asset locations (already on disk)

Extracted skill trees (read-only inputs for the build):

- `workspace/handoff/skills/founder-ghostwriter-setup/founder-ghostwriter-setup/SKILL.md`
- `workspace/handoff/skills/show-me-human/skills-main/` (HumanLayer plugin set: `rpi`, `show-me`, `design-control-loop`, `build-iterated-agentic-loop`, `narrow-react-prop-types`, `improve-claude-md`, `visual-pr` — MIT, © 2026 HumanLayer)

Original attachment paths (if the extracted trees are lost):

- `C:\Users\execu\.minimax\v2\assets\2026\12\08\21-38-47-846-...-# NONPROFIT + SOCIAL PURPOSE COLLINS AUDIT SKILL.txt`
- `C:\Users\execu\.minimax\v2\assets\2026\12\08\21-38-47-878-...-Founder Ghostwriter Skill Reference Guide.pdf`
- `C:\Users\execu\.minimax\v2\assets\2026\12\08\21-38-47-968-...-founder-ghostwriter-setup.zip`
- `C:\Users\execu\.minimax\v2\assets\2026\12\08\21-38-48-010-...-david-allen-getting-things-done-...-compress.pdf`
- `C:\Users\execu\.minimax\v2\assets\2026\12\08\21-38-48-041-...-Pitch_Anything_...pdf`
- `C:\Users\execu\.minimax\v2\assets\2026\12\08\21-38-48-176-...-mvp-SKILL.md`
- `C:\Users\execu\.minimax\v2\assets\2026\12\08\21-38-48-192-...-skills-main show me humnan.zip`
- `C:\Users\execu\.minimax\v2\assets\2026\12\08\21-38-48-235-...-TOP_1_PERCENT_DESIGN_GAUNTLET_PROMPT.md`

## Repo context for the builder

| Repo | State | Note |
|---|---|---|
| `executiveusa/groundwork-` | **Public, TypeScript, pnpm** — note the trailing hyphen | The target repo. Already contains a working nonprofit audit engine (CLI, 107-item KB, scoring, reports), six skills, a landing page, and an older handoff for ChatGPT. Start with `docs/handoff/00-EXISTING-BUILD.md`. |
| `morluto/rea` | Public, MIT, TypeScript, 493k stars | Reverse-engineering toolkit — the *method* source for "clone any app". Use its approach to study cofounder.co's product surface, not to vendor code. |
| `Jakeschincariol/replica-skill` | Public, MIT, Python, 11.8k stars | Eleven skills that clone an app: reverse-engineer → rebuild → test → fix. Use as the pipeline template for the "replicate a cofounder feature" work. |
| `NousResearch/hermes-agent` | Public, MIT | The always-on runtime: bots, cron, subagents, memory, skills, MCP client. |
| `RinDig/icm-architect` | Public, MIT | The ICM method and the workspace layer's contracts. |

## Ground rules for the builder

1. **Build, do not describe.** The owner explicitly said the *other* model writes the code. Gemini's job is implementation; this package is the spec.
2. **The owner may improve everything here.** These documents are constraints, not scripture. If Gemini finds a better shape, it changes the spec — and records why in `DECISIONS.md`.
3. **Never fabricate.** Nonprofit and small-business claims are the highest-stakes output this system produces. The verification taxonomy in `05-GUARDRAILS-AND-ACCEPTANCE.md` is non-negotiable.
4. **Simple on the outside, deep underneath.** The user-facing surface is one command and one chat window. Everything else is internal machinery.
5. **Human gates on consequential actions.** Sending money, sending messages in an organization's name, publishing to a website, filing anything, deleting anything. See the Instinct-parity surface in `03-ARCHITECTURE.md`.
