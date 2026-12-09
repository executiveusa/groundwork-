# 04 — Skills Manifest: what is being handed over, and how each piece plugs in

Every skill below is an *input to the build*, not something to install blindly. The rule for all
of them: **port the method, adapt the context, re-derive the calibration.** A skill that assumes
a specific client, a specific platform, or a specific model is a template, not a component.

---

## 1. `founder-ghostwriter-setup` — the Voice Engine

**Source:** `workspace/handoff/skills/founder-ghostwriter-setup/founder-ghostwriter-setup/SKILL.md`
(+ `Founder Ghostwriter Skill Reference Guide.pdf`, a visual one-page onboarding reference).
**Status:** a generalized playbook derived from a live founder-ghostwriting engagement. It is the
most valuable asset in this handoff because it is a *complete quality system*, not a prompt.

**Method in one line:** facts come from verified sources, voice comes from the client's verbatim
writing, style is enforced by countable checks, and every correction compounds in a ledger.
Never write from a description of the voice.

**Where it plugs in:** `content` department; workspace factory layer (`_shared/voice.md`,
`_shared/rules.md`); per-org record library under `02_grow/output/content/`.

**What to port, stage by stage:**

| Phase | Port as | Adaptation for a nonprofit/small-business org |
|---|---|---|
| 0 — Intake inventory | `01_establish` stage step: inventory + FOUND/MISSING checklist | Add: board/leadership roster, mission statements, existing brand/positioning docs, funder requirements |
| 1 — Facts layer | `research` department + `_shared/proof.md` | Add: IRS/registry records, 990s, impact data, program pages as primary sources; enforce `[UNVERIFIED]` markers and a consolidated flags list; when two internal sources disagree, record BOTH with attribution |
| 1.2 — Primary sources | Download-and-index routine (papers/reports/PDFs) | Becomes "download the 990, the annual report, the impact report, the grant guidelines"; verify the file is real; flag mismatches (a funder PDF that lists someone else's program) |
| 1.3 — Live-version check | Read the live Google Doc, not the stale copy | Same, for Google Drive-hosted policies and plans |
| 1.4 — Anchor bank | Every draft starts from a sourced anchor; used anchors are struck out; embargoed claims blocked | Anchor types: verbatim founder quote, verified statistic, dated public artifact, funder requirement line |
| 2 — Voice layer | `_shared/voice.md` | Scrape the founder's real posts verbatim; identify which era of posting is the wanted voice; capture spoken voice from calls; write the Voice Corpus with annotated moves; derive voice-DNA *from* samples, never impose |
| 2.5 — Calibrations | Per-org measured numbers: punchline budget, hedge density, emotional temperature, emoji habits, sentence-length range, analogy type, platform register | **Never carry calibrations across orgs.** Measure per org. This is stated three times in the source and must survive the port. |
| 3 — Rules layer | `_shared/rules.md` + slop lint + humanizer | Persona constraints: what the org structurally can/cannot say (fiscal sponsor rules, banned narratives, competitor rules, approval authority); banned patterns seeded from the universal list; stylometric humanizer with a rewrite-pair library grown from reviews |
| 4.0 — Topic plan + adversarial critique | New: the plan is approved BEFORE drafting | Critique must attack: is the peg stale (>1 month)? does it contradict published positioning? competitor adjacency? does it repeat a recent post? weak ideas get benched with named replacements. Batch size = the org's committed cadence, counted explicitly |
| 4.1–4.5 — Gates A–E | The gate chain | Gate A accuracy (claim → primary source; **dates are claims**); B banned patterns; C sameness across the batch; D calibrated voice pass; E stylometric humanizer |
| 4.6 — Cold adversarial review | **Never drop this gate** | A fresh-context reviewer holding only the founder's verbatim posts + ban list + rewrite pairs, with zero knowledge of the drafting. The writer cannot review itself. |
| 4.7 — Delivery | Post text + claims-with-sources block + open client-only questions | Same, plus scheduling notes: sibling posts ≥1 week apart; never place two benchmark/research posts adjacent; keep thesis posts separated; align launch content to launch date |
| 5 — Feedback loop | `_ledger/corrections.md` → `_ledger/promoted-rules.md` | BEFORE / AFTER / TYPE / RULE / STATUS; promoted patterns become ban-list or constraint entries; update the README map in the same session as any structural change |
| Day-of reactive track | Separate from evergreen batches | News decays in 48h: find the live peg the same day, verify the primary artifact (whose chart, whose claim), draft with translations for non-expert readers, deliver same day — still gated |

**Hard constraints inherited:** state the first time the pipeline runs roughly how many agents
the work implies and get a yes — the approval then stands for the engagement. If parallel agents
are refused, say plainly what degrades. Never quietly substitute single-context drafting.

**Universal ban list (carry verbatim as the seed):** no dashes; no staccato chains; active voice;
banned words "shift/gap/leap/gains/solid/practical/clicked/shifted/the result was clear:"; no
vague statements; no "it's not x, it's y" / antithesis / negation-mirror / then-now templates; no
question segues; no "The focus is simple."-family; no "No speeches. No discussion." format; plain
operational language; nothing with "actually matter". Learned universals to carry too: no
dramatized pre-framing, no poetic metaphor (mechanical/institutional analogies only), no wistful
closers, no symmetric antithesis machines, punchline stacking is the strongest AI signature
(budget per client), no glue sentences, no press-release verbs (earmarked, unveiled, slated), no
abstract back-referents, no positioning tropes ("sits at the intersection of"), no sweeping
absolutes, dates only from sources, no withheld-punchline structure, concrete instances first,
conventional ≠ crafted.

**Do not port:** the specific reference client's numbers, the "Reactivity Loop" brand voice, or
the LinkedIn-first cadence assumptions. Those were that client.

---

## 2. `rpi` + the HumanLayer plugin set — the Engineering Workflow

**Source:** `workspace/handoff/skills/show-me-human/skills-main/` (MIT, © 2026 HumanLayer).
**Contents:** `rpi` (research → design discussion → PRD → TDD → structure outline → implement →
iterate), `show-me` (visual explanation: pseudocode, call trees, component trees, Mermaid,
diffs, focused HTML artifacts), `design-control-loop` (closed-loop design refinement with a
control-loop taxonomy), `build-iterated-agentic-loop` (agent iteration harness), `narrow-react-prop-types`
(prop narrowing with memory), `improve-claude-md` (context-file hygiene), `visual-pr` (visual PR
descriptions).

**Where it plugs in:** the builder's own development loop, *and* as a first-class citizen of the
product — the `research` and `design` departments run on RPI semantics.

**How to use it:**

- `rpi` is the **phased, human-gated** workflow the product embodies. Use it to build the product
  itself, phase by phase, writing artifacts into `.agents/artifacts/<task-slug>/` with numbered
  filenames and `repos: [{identifier, sha}]` frontmatter.
- Its "one phase per context window" rule is exactly the ICM token discipline and exactly the
  one-clean-context-per-artifact rule from the ghostwriter method. Keep them consistent.
- `show-me` is the **explanation layer for a non-technical owner**: when the system shows a
  dossier, a funnel, or a compliance timeline, it should be a diagram or a focused HTML artifact
  with real labels and data — not a wall of markdown.
- `design-control-loop` powers the design department's iteration: score → critique → revise →
  re-screenshot, with a measurable control variable (the 0–10 scorecard).
- `improve-claude-md` teaches the system to keep its own context files healthy — relevant because
  the org workspace's `AGENTS.md` and `CONTEXT.md` are exactly that.

**License:** MIT, © 2026 HumanLayer — retain the copyright notice in all copies/substantial
portions. Attribute in the repo's `NOTICE`/`LICENSE` and in any redistributed plugin bundle.

---

## 3. `NONPROFIT + SOCIAL PURPOSE COLLINS AUDIT` — the Trust Engine

**Source:** `assets/nonprofit-collins-audit-SKILL.txt` (workspace copy) — full-spectrum audit of
website, brand, trust, funding, public record, search, compliance, proof, technical readiness.

**Port as:** the `compliance` + `design` departments' flagship routine: **"Prove It"** —
a quarterly full audit producing the funder-facing diligence answer.

**Phases to port (1–11 + output contract):** identity resolution (identity table: website says vs
public record says, status, source, discrepancies flagged) · public-record and due-diligence
research · internet footprint ("what does a funder see?") · three benchmark groups (world-class
digital bar / best-in-class nonprofits / real competitive set, with a comparison table) ·
Collins-level design audit (visual identity, hierarchy, editorial composition, originality, mobile
composition) · homepage audit (8 questions + section-by-section slop detection) · mission and
theory-of-change audit (problem → population → geography → intervention → mechanism → outcomes →
evidence → scale → time → next step) · program audit (with the OUTPUT / OUTCOME / IMPACT CLAIM
distinction enforced) · proof system audit (claim → evidence → source → current? → publicly
verifiable? → confidence) · plus accessibility, mobile-as-separate-design-mode (320/360/390/430/
tablet/laptop/wide), technical reliability, privacy and data governance, and the
"would a sophisticated foundation officer come away with greater confidence rather than more
questions?" final standard.

**Non-negotiable rules inherited:** verify before judging (every finding is VERIFIED FACT /
STRONG EVIDENCE / INFERENCE / UNVERIFIED CLAIM / MISSING INFORMATION / POTENTIAL RISK / NEEDS
HUMAN-LEGAL-ACCOUNTING REVIEW) · proof before claims (no claim without an outsider-verifiable
source) · subtraction before addition · do not self-approve (a deploy is not proof) · never
declare 501(c)(3) status unless verified from an authoritative source · never assume tax
deductibility · never assume a registration, license, insurance policy, safeguarding policy,
background-check process, financial control, or media release exists because the org looks
legitimate · do not sensationalize (distinguish allegation / complaint / adjudicated finding /
administrative status / outdated record) · investigate before asking the human, but never invent
facts to fill gaps.

---

## 4. `TOP 1 PERCENT DESIGN GAUNTLET` — the Design Engine

**Source:** `assets/top1pct-design-gauntlet.md` (workspace copy).
**Port as:** the `design` department's release gate.

Non-negotiables: Steve Krug clarity (10-second rule; header = 3–5 links + 1 dominant CTA; zero
homepage distractions) · zero hard edges (sculptural ovals, `rounded-full` CTAs, `rounded-2xl/3xl`
media and cards, circular icon buttons, 24×24 open-source SVG glyphs in tactile medallions) ·
custom scroll transitions (tonal surface shifts, viewport-triggered choreography, eased
`[0.22, 1, 0.36, 1]`, `prefers-reduced-motion` respected) · art of reduction (no decorative
`01/02/03` index numbers, no duplicate sections, no AI copy tells — no "delve/foster/robust/
bespoke/seamless/empower/transformative", no em-dash spam, no emojis in professional UI, no
invented metrics, no fake testimonials, no stock clichés) · and the truth-and-legal exception:
never cut required legal disclosures, consent gates, accessibility, or factual provenance to
make a page shorter.

Process: Phase 0 real-world inspection (build and launch locally, real Chrome screenshots at
1440×900 and 390×844, light and dark, homepage + conversion page) → Phase 1 brutal 0–10 scorecard
across six dimensions (10-second clarity, originality/voice, typography & scroll pacing,
zero-hard-edge craft, reduction/anti-slop economy, conversion path & trust) with a **9.0/10 release
bar in every dimension** → Phase 2 show the audit before editing (What I Found / KEEP VERBATIM /
REMOVE / UPGRADE / single approval question) → Phase 3 surgical execution and verification loop
(0 errors, 0 console errors, 0 horizontal overflow, reduced-motion fallback, re-score ≥ 9.0,
commit locally, never push to paid deploys without explicit approval).

**MCP dependencies:** Awwwards MCP for niche benchmarking (typography pairings, scale, grid) and
21st.dev Magic MCP for high-craft primitives — both via `.mcp.json` with env vars, never hardcoded
keys. Gemini must not silently fall back to Inter/Roboto defaults.

---

## 5. `mvp-SKILL` — the Scope Discipline

**Source:** `assets/mvp-SKILL.md` (workspace copy) — Sahil Lavingia's Minimalist Entrepreneur:
manual → processized → productized; ship in a weekend; one thing; no polish; charge money; use
existing tools (Carrd, Gumroad, Stripe, Airtable, Google Forms, Zapier, Notion); four build
questions (weekend-shippable? life slightly better? will someone pay? fast feedback?); the
essentials checklist (name → domain → simple site → social accounts → payments → email).

**Port as:** the v1 scope contract for the product *and* for the system's advice to small
businesses. Specifically: the first onboarded organization must be able to run its business
**manually first**, with the system documenting the steps, then systematizing them, and only then
automating. That is also the correct product rollout: the first release should be one pipeline
done end-to-end (e.g. **Prove It**: audit + proof inventory + impact report), not eleven
half-finished departments.

---

## 6. Reference books — extract the method, don't copy the text

| Source | Extract |
|---|---|
| *Getting Things Done* (Allen) | The five steps (capture → clarify → organize → engage → reflect), the six-level horizon model (ground → projects → areas → goals → objectives → actions), "hard vs soft" and "one-minute vs multi-step" action handling, weekly review as the system of record. Use to define the `ops` department's routines and the weekly review artifact. |
| *Pitch Anything* (Oren Klaff) | STRONG method (Simple, Tell, Demonstrate, Get a decision, Build on it, Point, Demonstrate again), the SPIN sequence (Situation, Problem, Implication, Need-payoff), the "Can you do this?" and "Babka" patterns for opening conversations. Use in the `growth` department for funder approaches and warm outreach drafts — and in the fact that every pitch must end in a **specific, dated decision request**, not "we'd love to chat." |

---

## 7. Adjacent skill packs worth mining (available, not yet handed over)

The build agent should treat these as a menu, importing only what it uses and preserving
licenses:

- **ICM architect** (`icm-architect`) — the canonical ICM method, ten invariants, five forms,
  walk test, templates. This is the single most important reference for the workspace layer.
- **Replica family** (`replica-*`) — reverse-engineer → rebuild → test → fix; used to study
  cofounder.co's product surface and to build the "clone a cofounder capability" routine.
- **`agent-browser` / `browser-harness` / `browser-automation-testing`** — headless and CDP
  browser control for the audit and verification layers.
- **`no-ai-slop` / `unslop` / `art-of-reduction` / `technical-writing`** — shared slop-lint and
  reduction standards; align with the ghostwriter's universal ban list rather than duplicating it.
- **`mvp`**, **`research`**, **`deep-research`** — scope discipline and research rigor.
- **`principle-*`** — architectural discipline rules (fix root causes, idempotent operations,
  model the domain, prove it works).
- **`cosmos-fresh-docs-radar`** — the "current official docs first" rule, applied to Gemini,
  Composio, Firecrawl, MCP, and Hermes APIs; the builder must verify API surfaces against live
  docs rather than memory.
- **`mcode-tools-master`** — the connector/App discovery pattern the builder should imitate for
  its own integration layer: discover tools before assuming they exist.

---

## 8. Placement rules for the builder

1. **Copy, don't import.** Every ported skill lands under `skills/<name>/` in the repo with
   `SKILL.md` frontmatter (`name`, `description`) so it is a valid Agent Skill in every client
   that reads the format (Codex, Gemini CLI, Hermes via `skills.external_dirs`, Claude Code,
   Cursor, Copilot).
2. **Every skill gets a context contract.** A skill that assumes a working directory, a client,
   or a cadence must be re-derived per organization — see the ghostwriter calibrations rule.
3. **Keep the source attribution.** MIT attribution for the HumanLayer set; note the provenance of
   the ghostwriter method and the audit/gauntlet prompts in `NOTICE`.
4. **No skill may bypass the gateway.** Skills describe *how*; the gateway decides *whether it may
   act*. Any skill that sends, spends, publishes, files, or deletes must route through the
   approval service.
5. **Skills are versioned with the workspace.** A rule learned from a correction is stored in the
   org's ledger, not by editing the shared skill.
