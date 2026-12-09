# Sources for the skill ports (where the original material lives)

The porting instructions in `04-SKILLS-MANIFEST.md` are self-contained — every method you need
to write the ports is transcribed there. This file tells you where the originals are, in case you
want the full text, and what license each carries.

| Source | Origin | License | Where it is now |
|---|---|---|---|
| Founder Ghostwriter — System Setup (`SKILL.md`, ~86 lines) | Generalized from a live founder-ghostwriting engagement | Proprietary (owner's) | Attached to the original request; the full method is transcribed in `04-SKILLS-MANIFEST.md` §1 |
| Founder Ghostwriter — Skill Reference Guide (PDF, 1 visual page) | Owner's onboarding reference | Proprietary (owner's) | Attached to the original request |
| HumanLayer plugin set: `rpi`, `show-me`, `design-control-loop`, `build-iterated-agentic-loop`, `narrow-react-prop-types`, `improve-claude-md`, `visual-pr` | `skills-main` repository, © 2026 HumanLayer | **MIT** | `skills-main/` attached to the original request; also published as an open Agent Skills plugin set — port and retain the MIT notice |
| Nonprofit + Social Purpose Collins Audit (full-spectrum prompt) | Owner's audit method | Proprietary (owner's) | Attached to the original request; transcribed in `04-SKILLS-MANIFEST.md` §3 |
| TOP 1 PERCENT DESIGN GAUNTLET (system prompt) | Owner's design method | Proprietary (owner's) | Attached to the original request; transcribed in `04-SKILLS-MANIFEST.md` §4 |
| `mvp` — Minimalist Entrepreneur | Sahil Lavingia's method, via the Minimalist Entrepreneur | Method, MIT-compatible | Attached to the original request; transcribed in `04-SKILLS-MANIFEST.md` §5 |
| *Getting Things Done* | David Allen | Book — **do not reproduce text**; extract the method | Attached to the original request; the extracted method is in `04-SKILLS-MANIFEST.md` §6 |
| *Pitch Anything* | Oren Klaff | Book — **do not reproduce text**; extract the method | Attached to the original request; the extracted method is in `04-SKILLS-MANIFEST.md` §6 |
| `icm-architect` | `RinDig/icm-architect` | MIT | `https://github.com/RinDig/icm-architect` — `gemini skills install` or read `SKILL.md` + `references/core.md` |
| Hermes Agent | `NousResearch/hermes-agent` | MIT | `https://github.com/NousResearch/hermes-agent` |
| `morluto/rea` | Reverse-engineering toolkit | MIT | `https://github.com/morluto/rea` — **method reference**; do not vendor |
| `Jakeschincariol/replica-skill` | Eleven app-cloning skills | MIT | `https://github.com/Jakeschincariol/replica-skill` — **method reference**; do not vendor |

## Rules for porting

1. **Port the method, not the text.** For the two books, extract the framework and write your own
   instructions — do not copy passages.
2. **Owner's own material (ghostwriter, Collins audit, design gauntlet, mvp)** is the owner's
   intellectual property and stays internal to this repo. Do not publish it to a public registry
   or the ChatGPT Plugin Directory without the owner's explicit approval.
3. **HumanLayer's MIT material may be redistributed** with the notice retained:
   `MIT License / Copyright (c) 2026 HumanLayer` — keep it in the repo's `LICENSE`/`NOTICE` and in
   the ported skill folders.
4. **Re-derive, never copy, the calibrations.** The ghostwriter method's own rule: per-client
   measurements are measured per client; never carry numbers across organizations.
5. **Every ported skill must be a valid Agent Skill**: `SKILL.md` with `name` and `description`
   frontmatter, so it loads in Codex, Gemini CLI, Hermes (`skills.external_dirs`), Claude Code,
   Cursor, and GitHub Copilot.
6. **No ported skill may bypass the approval gateway.** Skills describe *how*; the gateway decides
   *whether it may act*.
