# 00 — The existing build, file by file, and what each piece becomes

This is the reconciliation layer between the repo that exists and the platform being specified.
Read it before changing anything, so you extend the system rather than replace it.

---

## 1. Current repository inventory

```
groundwork-/
├── .env.example  .gitignore  README.md  package.json  pnpm-lock.yaml  tsconfig.json
├── bin/audit.mjs                    # CLI entry (tsx src/cli.ts)
├── src/
│   ├── cli.ts        # commander surface: init scan search presence checklist prompt analyze report lookup-ein find-org kb-check
│   ├── brand.ts      # single rename point for "Groundwork"
│   ├── crawl.ts      # same-origin crawler, SSRF-guarded, page cap
│   ├── technical.ts  # title/description/h1/alt/viewport/canonical/JSON-LD/forms/legal links
│   ├── records.ts    # ProPublica Nonprofit Explorer lookup
│   ├── search.ts     # query planner + optional Firecrawl
│   ├── presence.ts   # found / not_found / unknown — never accuses on weak evidence
│   ├── analyze.ts    # builds prompt from profile + evidence + applicable checklist → findings JSON
│   ├── schema.ts     # zod schema for findings
│   ├── scoring.ts    # 20 categories, weights normalized (sum 104), release gates, SHIP/HOLD/REBUILD/INVESTIGATE
│   ├── report.ts     # HTML (print CSS) + Markdown + CSV roadmap (30/60/90)
│   ├── kb.ts  paths.ts
├── kb/
│   ├── checklist.yaml            # 107 items, applicability tags, NWK precedents
│   ├── presence-directory.yaml   # 41 listings
│   ├── legal-basics.yaml         # 38 questions, 24 flagged LEGAL REVIEW REQUIRED
│   └── nwk-lessons.md
├── skills/
│   ├── nonprofit-audit/SKILL.md           # orchestrator
│   ├── presence-and-records/SKILL.md
│   ├── legal-basics-review/SKILL.md
│   ├── grant-readiness/SKILL.md
│   ├── repair-sprint/SKILL.md
│   └── landing-page-director/{SKILL.md,REFERENCE.md}
├── research/
│   ├── collins-design-rules.md  legal-basics.yaml  presence-directory.yaml  pricing.md  references.md
├── landing/            # index.html styles.css privacy.html thanks.html robots.txt netlify.toml DESIGN_LOCK.md
├── docs/                # ARCHITECTURE.md WORKFLOW.md PRICING.md HANDOFF_FOR_CHATGPT.md PROMPT_FOR_CHATGPT.md
└── tests/               # core.test.ts  crawl.integration.test.ts
```

---

## 2. What each existing piece becomes in the platform

| Existing | Platform role | Change required |
|---|---|---|
| `bin/audit.mjs` + `src/cli.ts` | The **evidence engine**, invoked by the `research` and `compliance` departments and by the plugin's tools | Add a non-interactive mode (JSON out) so the agent can call it; keep the CLI for humans |
| `src/crawl.ts` | `research` + `design` department crawler | Keep the SSRF guard and page cap; expose as a tool |
| `src/technical.ts` | Deterministic technical evidence | Keep; add it to the design gauntlet's evidence set |
| `src/records.ts` | Public-record lookup (ProPublica) | Extend with IRS TEOS, Candid, Secretary of State, state charity registries |
| `src/search.ts` | Outside-world query planner + Firecrawl | Reuse the Firecrawl integration for full-site crawls |
| `src/presence.ts` | Where the org is — and is not — listed | Keep the never-accuse semantics exactly |
| `src/analyze.ts` | The reasoning layer | **Swap to provider-agnostic; default `gemini-4-neon`** |
| `src/schema.ts` | The findings contract | Verify Gemini structured output round-trips it; extend with `confidence` + `verification` fields matching the taxonomy in `05-GUARDRAILS-AND-ACCEPTANCE.md` |
| `src/scoring.ts` | Release gate | Keep; expose as a gate the `design` department must clear |
| `src/report.ts` | The human-facing artifact | Add JSON export + a "recommendations only" mode for the agent |
| `kb/checklist.yaml` (107 items) | The backbone of the `compliance` department | Add queryable tags (jurisdiction, org type, population, funder type) so the agent selects applicable items without loading all 107 |
| `kb/presence-directory.yaml` (41) | The `presence` routine | Add verification status + last-verified date per entry |
| `kb/legal-basics.yaml` (38) | The `compliance` department's question set | Add "who answers" (counsel / fiscal sponsor / the org) and a jurisdiction filter |
| `kb/nwk-lessons.md` | Real-world lessons | Promote into the reasoning prompt and the repair-sprint skill |
| `skills/nonprofit-audit` | The `compliance` department's orchestrator | Keep as the canonical pipeline definition |
| `skills/presence-and-records` | `research` department | Keep |
| `skills/legal-basics-review` | `compliance` department | Keep |
| `skills/grant-readiness` | `growth` department | Keep |
| `skills/repair-sprint` | `design` + `ops` departments | Keep |
| `skills/landing-page-director` | `design` department; also the plugin's landing skill | Keep `REFERENCE.md` — it holds the owner's workflow |
| `landing/` + `DESIGN_LOCK.md` | The product's marketing surface AND the design-quality reference | Keep; the design department must match this bar, not exceed it arbitrarily |
| `docs/PRICING.md` | The current service pricing | Keep; the platform adds a product line beside it, it does not replace it |
| `docs/WORKFLOW.md` | The human workflow | Extend with the agent-in-the-loop variant |
| `research/collins-design-rules.md` | The design bar | Keep; the gauntlet skill references it |
| `research/references.md` | Reference repos and firms | Add `morluto/rea`, `Jakeschincariol/replica-skill`, `NousResearch/hermes-agent`, `RinDig/icm-architect`, Composio, Firecrawl |

---

## 3. The model swap (the one surgical change to existing code)

Today: `src/analyze.ts` uses `@anthropic-ai/sdk` with `claude-opus-5-5`, streaming, structured
output; fallback route writes an analysis brief for Claude Code and validates a hand-written
`findings.json`.

Target: one reasoning interface, several providers.

```
src/reasoning/
├── client.ts        # interface: { model, systemInstruction, context, schema } → { findings, usage }
├── gemini.ts        # gemini-4-neon: thinking level (low|medium|high|xhigh), response schema, 1M context
├── anthropic.ts     # existing path, preserved as fallback
└── index.ts         # provider selection by env (REASONING_PROVIDER / REASONING_MODEL)
```

Requirements:
- `gemini-4-neon` is the default. Thinking level is a per-call parameter: `xhigh` for compliance
  verdicts and design scorecards, `high` for analysis, `low`/`medium` for mechanical edits.
- The 1M context window is a feature: the whole applicable checklist slice + evidence + the
  org's `_shared/` factory layer fits in one context. Prefer one call with the full evidence set
  over multiple partial calls.
- Temperature stays at the API default (1.0). Determinism comes from the schema and the gates,
  not from the temperature.
- The zod schema in `src/schema.ts` must survive Gemini structured output. If the API rejects it,
  simplify the schema — do not weaken validation.
- Report token usage per call so the budget meter in the gateway can enforce per-org ceilings
  ($3/1M input, $15/1M output).

---

## 4. From service to platform: the pricing continuity

`docs/PRICING.md` defines a service ladder (free scan → $500 starter → full audit → repair sprint →
monthly care). The platform is not a replacement for it — it is the **monthly care tier plus a
productized agent**, and it must not break the fixed-fee rule (fees fixed, never contingent on a
grant award, no percent-of-award pricing).

| Existing tier | Platform equivalent | What changes |
|---|---|---|
| Free scan | The plugin's free entry point | Same limits, same public-info-only rule, but delivered in ChatGPT instead of a manual run |
| $500 starter | A guided workspace session | Same deliverable; the audit engine now runs the work |
| Full audit | The `Prove It` pipeline | Same report, produced by the agent, reviewed by a human |
| Repair sprint | The `design` + `ops` departments | Repairs proposed as artifacts, executed after approval |
| Monthly care | **The always-on platform** | New: the 24/7 agent team on a goal, with monthly reporting |
| — | **New line:** multi-organization platform license | The whole agent team for one org, per-org metering |

---

## 5. Known gaps that carry into the platform build

From `docs/HANDOFF_FOR_CHATGPT.md`, still true and still owned by the builder:

- The live API analysis path has never been run against a real key in a build sandbox. Test it
  first with a real key, on a site the owner controls.
- The crawler was tested only against a local fixture server. Run it on three real sites.
- Pricing figures come from vendor blogs and anecdotes; re-verify by quoting the first 5–10
  prospects.
- 34 of 41 listing URLs were verified by search, not a direct page load; spot-check them.
- The COPPA entry says the FTC amended its rule in 2025 without dates. Confirm on the FTC site.
- The landing privacy page is a draft: it needs the operator's legal name and contact address.
- "Groundwork" is not trademark-searched; `src/brand.ts` is the one rename point.

New gaps that this platform introduces and must own:

- The agent's memory store: git-tracked markdown + keyword/alias retrieval + a nightly reconciler
  (the Instinct-proven shape), never embeddings, so a human can read and edit it.
- Multi-organization isolation for workspace paths, Composio sessions, credentials, caches, and
  logs — including in shared caches and traces.
- A kill-switch and a purge path: revoke a connection, delete an org's data, prove both.
- Recovery drill: kill the agent mid-run, restart, confirm no partial state was written
  (fencing token rejects the stale writer).

---

## 6. Ports to add under `skills/`

See `04-SKILLS-MANIFEST.md` for the full porting instructions. Summary of what lands:

```
skills/
├── (existing six — unchanged)
├── founder-ghostwriter/        # facts layer → voice corpus → rules → gates A–E → cold review → ledger
├── nonprofit-trust-audit/      # the Collins nonprofit audit, as a runnable routine ("Prove It")
├── design-gauntlet/            # Top-1% gauntlet: capture → scorecard → reduction checks → 9.0 gate
├── rpi/                        # MIT © HumanLayer: research → design → PRD → TDD → outline → implement
├── design-control-loop/        # MIT © HumanLayer
├── build-iterated-agentic-loop/# MIT © HumanLayer
├── show-me/                    # MIT © HumanLayer: explain results visually to a non-technical owner
├── visual-pr/                  # MIT © HumanLayer
├── narrow-react-prop-types/    # MIT © HumanLayer
└── improve-claude-md/          # MIT © HumanLayer: context-file hygiene for AGENTS.md/CONTEXT.md
```

Every ported skill must be a valid Agent Skill (`SKILL.md` with `name` + `description` frontmatter)
so it loads in Codex, Gemini CLI, Hermes (`skills.external_dirs`), Claude Code, Cursor, and Copilot.
Retain MIT attribution for the HumanLayer set.

---

## 8. Built since this handoff was written (2026-12-09)

The first three phases of the sequence in `HANDOFF_FOR_GEMINI.md` §6 are now code in this repo.
**Do not rebuild them.** Verify them, extend them, and use them.

| Phase | What exists now | Where |
|---|---|---|
| **P0 — provider-agnostic reasoning** | `src/reasoning/`: `types.ts` (Reasoner interface), `gemini.ts` (Gemini 4 Neon over the Interactions API, REST, no new dependency), `anthropic.ts` (the previous path, kept as fallback), `schema.ts` (zod → JSON Schema, sanitized to the subset Gemini accepts), `pricing.ts` (verified $3/1M in, $15/1M out). `src/analyze.ts` now goes through it; `REASONING_PROVIDER` / `REASONING_MODEL` / `REASONING_THINKING_LEVEL` select the provider, model and thinking level | `src/reasoning/`, `src/analyze.ts`, `.env.example` |
| **P1 — ICM workspace** | `src/workspace/`: `template.ts` (the four-stage template), `generate.ts` (instantiate by copying, knowledge base copied into `_shared/kb/`), `walk.ts` (the cold walk test: entry file small and routing, contracts complete, inputs resolvable, one home per fact, token budget). Instances live in `clients/<slug>/workspace/` (git-ignored) | `src/workspace/`, `tests/workspace.test.ts` |
| **P2 — approval gateway** | `src/gateway/`: `types.ts` (action and approval contracts), `hash.ts` (sha256 over canonical JSON), `approval.ts` (propose → approve/deny/dismiss, and `assertApproved`, which refuses an action whose hash no longer matches what a human approved), `receipt.ts` (what was read, sent, skipped, what it cost), `audit.ts` (append-only hash-chained log), `budget.ts` (per-org ceilings), `store.ts` (state in `clients/<slug>/gateway/`, git-ignored) | `src/gateway/`, `tests/gateway.test.ts` |

CLI: `audit workspace <slug>`, `audit walk <slug>`, `audit propose|approve|deny|dismiss|approvals|receipt|audit|budget <slug>`.
Tests: 49 pass (13 before), `pnpm typecheck` clean.

Also fixed: `bin/audit.mjs` now runs the CLI through tsx's ESM loader with the current node binary
instead of spawning the package-manager shim, which mangled arguments containing spaces on Windows.

### The Hermes runtime is installed (2026-12-10)

A dedicated Hermes agent now exists on the owner's machine, in its own home
(`%LOCALAPPDATA%\hermes-groundwork`) — its own config, memory, sessions, skills, cron store and
state database, never shared with another Hermes agent.

| Piece | State |
|---|---|
| Runtime | Hermes Agent `git.818cc18` (2026.9.24), source install, Python 3.14.9, own isolated home |
| Model | Gemini 4 Neon on the native Gemini endpoint (`https://generativelanguage.googleapis.com/v1beta`), `agent.reasoning_effort: xhigh`; fallback chain Neon → Carbon |
| Approvals | `mode: manual`, and `cron_mode` / `single_query_mode` / `unattended_mode` all `deny` — an overnight job may draft but cannot send |
| Delegation | `max_concurrent_children: 3`, `max_spawn_depth: 1`, `subagent_auto_approve: false` |
| Skills | The repo's six skills load as external skills and are enabled |
| Tool layer | Firecrawl (`https://mcp.firecrawl.dev/v2/mcp`) and Rube/Composio (`https://rube.app/mcp`), both OAuth, Rube marked `trust: untrusted` so every call asks |
| Project context | `AGENTS.md` at the repo root is the agent's context file |

The reproducible version of all of that is `hermes/` in this repo: `config.yaml` (every setting,
with the source in Hermes it was verified against), `SOUL.md`, `.env.example`, and `bootstrap.ps1`,
which stands the whole agent up with one command.

**What is still missing:** a Gemini API key. `hermes doctor` is green apart from that one line —
without a key the agent installs and configures but cannot run a turn.

**Still to build** (unchanged): the ChatGPT plugin package, the voice engine, the grow and design
departments, hardening, and the pilot. The gateway is the gate they must all route through.

---

## 9. Do not

Rebuild the CLI, the evidence layer, the scoring model, or the knowledge base · change prices ·
add testimonials, stats, or client names · publish the landing page or turn indexing on without the
owner's go-ahead · rename the brand without the owner · let any department send, spend, publish,
file, or delete without the approval gateway · introduce a multi-tenant SaaS architecture in a
phase that has not been signed off · commit anything from `clients/`, `.env`, or `node_modules/`.
