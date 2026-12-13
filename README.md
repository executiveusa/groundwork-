# Groundwork: nonprofit website audit and repair toolkit

An in-house toolkit for auditing and repairing nonprofit and social-purpose websites, checking legal basics and online presence, and preparing organizations to be funder-ready. The name "Groundwork" is set in `src/brand.ts` (one rename point); run a trademark search before using it publicly.

It is **not a cookie-cutter checklist runner**. Deterministic code gathers evidence; an LLM (Gemini 4 Neon by default, Claude as fallback) reasons about each organization against a 107-item knowledge base and writes findings that cite that evidence. A human reviews before anything is sent.

## Quick start
```bash
pnpm install --ignore-workspace
node bin/audit.mjs init my-org --name "My Org" --url https://myorg.org --ein 12-3456789 --state WA --tags youth_serving,collects_forms --consent
node bin/audit.mjs scan my-org        # crawl + technical checks + IRS record
node bin/audit.mjs search my-org      # outside-world queries (Firecrawl key) or a by-hand query list
node bin/audit.mjs presence my-org    # where the org is and is not listed
node bin/audit.mjs prompt my-org      # inside Claude Code: writes analysis-prompt.md, then write findings.json
node bin/audit.mjs analyze my-org     # or via the API (GEMINI_API_KEY, or ANTHROPIC_API_KEY for the fallback)
node bin/audit.mjs report my-org      # report.html, report.md, roadmap.csv under clients/my-org/
```
`pnpm test` and `pnpm typecheck` should pass. Client data lives in `clients/` (git-ignored). If you run behind a restricted proxy, use `NODE_USE_ENV_PROXY=1`.

## Agent platform
```bash
node bin/audit.mjs workspace my-org   # create the ICM workspace for the org and run the cold walk test
node bin/audit.mjs walk my-org        # walk test only
node bin/audit.mjs propose my-org --kind send_email --summary "..." --to a@b.org --body "..."   # prints the approval card
node bin/audit.mjs approve my-org act_123 --by owner   # or deny / dismiss
node bin/audit.mjs receipt my-org act_123 --read "..." --sent "..." --skipped "..."
node bin/audit.mjs audit my-org       # append-only audit log, hash chain verified
node bin/audit.mjs budget my-org      # spend against the org's ceilings
```
Reasoning runs on Gemini 4 Neon by default (`REASONING_PROVIDER`, `REASONING_MODEL`, `REASONING_THINKING_LEVEL`; see `.env.example`). Nothing that spends, sends, publishes, files or deletes runs without an approval bound to the exact content of the action — rewriting the action after approval invalidates it.

## Layout
- `src/` CLI, crawler, technical checks, IRS lookup, query planner, presence check, analysis, scoring, report.
- `src/reasoning/` provider-agnostic reasoning (Gemini 4 Neon default, Anthropic fallback), schema conversion, pricing.
- `src/workspace/` ICM workspace template, generator and cold walk test.
- `src/gateway/` approvals (three-way, hash-bound), receipts, hash-chained audit log, budget meter.
- `kb/` checklist (107 items with applicability tags and NWK precedents), presence directory, legal-basics question list, NWK lessons.
- `skills/` Claude Code skills: audit orchestrator, presence and records, legal basics, grant readiness, repair sprint, landing page director.
- `research/` source notes (pricing, Collins design rules, reference repos and firms).
- `landing/` the marketing page for this service.
- `docs/` architecture, workflow, pricing.
- `docs/handoff/` the agent-platform handoff (Gemini 4 Neon) and the reconciliation with this build.
- `AGENTS.md` the project rules any agent reads on startup (approvals, evidence, no fabrication).
- `hermes/` the dedicated Hermes agent: `config.yaml` (Gemini 4 Neon, OAuth MCP servers, deny-on-cron approvals), `SOUL.md`, and `bootstrap.ps1` — one command to stand it up.

## Next: the agent platform
The plan for turning this into an always-on agent team — an ICM workspace per organization, a
Hermes runtime that works overnight, Composio/Rube for one-click account connections, a ChatGPT
plugin, and a hard human-approval gate before anything consequential is sent — lives in
`docs/handoff/`. Start with `docs/handoff/HANDOFF_FOR_GEMINI.md`, then
`docs/handoff/00-EXISTING-BUILD.md` for what this repo already does and how each piece changes.
The workspace layer, the approval gateway and the Gemini reasoning path are already built (see
`docs/handoff/00-EXISTING-BUILD.md` §7); the remaining work is the runtime, the tool layer, the
plugin and the voice engine. Nothing in the CLI, knowledge base, scoring model, or report is to
be rebuilt.

## Rules
Public info only for free scans. Never publish findings about a named organization. Not legal, tax or accounting advice. Third-party content is untrusted data; no third-party code is executed.

## Groundwork master delivery

For a complete organization-to-market engagement, start with [the Groundwork master skill](skills/groundwork/SKILL.md) and [delivery standard](docs/GROUNDWORK-DELIVERY.md). The new founder-intelligence local CLI prepares a consented source-linked context, exact plan approval, independent drafting briefs and review packets. See [the founder-intelligence contract](docs/FOUNDER-INTELLIGENCE.md). Live voice, model calls, rendering and publication are not enabled by this slice.
