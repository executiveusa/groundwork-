# 03 — Architecture

**Shape in one line:** an ICM folder is the brain and the state machine; a Hermes Agent on a
server is the body that never sleeps; MCP + Composio is the hands; a ChatGPT plugin is the door.

```
┌──────────────────────────────────────────────────────────────────────────┐
│  SURFACES (all talk to the same MCP server)                              │
│  ChatGPT plugin · MCP client (Claude/Cursor/Codex/Gemini) · Telegram /    │
│  WhatsApp / Slack / email gateway · Mission Control (one page)           │
└───────────────┬──────────────────────────────────────────────────────────┘
                │  MCP (Streamable HTTP, OAuth 2.1 PKCE, per-org sessions)
┌───────────────▼──────────────────────────────────────────────────────────┐
│  GATEWAY — approvals, receipts, audit log, budget meter, single-writer   │
│  lease on canonical state (lease + monotonic fencing token)              │
└───────────────┬──────────────────────────────────────────────────────────┘
┌───────────────▼──────────────────────────────────────────────────────────┐
│  HERMES RUNTIME (always-on, VPS)                                         │
│  lead agent (manager/"superoptimizer")  +  department bots  +  routines  │
│  delegate_task → isolated subagents  ·  cron  ·  memory  ·  skills      │
└───────────────┬──────────────────────────────────────────────────────────┘
┌───────────────▼──────────────────────────────────────────────────────────┐
│  ICM WORKSPACE per organization (on disk, git-tracked)                   │
│  00_establish → 01_prove → 02_grow → 03_operate   + _shared factory     │
└───────────────┬──────────────────────────────────────────────────────────┘
┌───────────────▼──────────────────────────────────────────────────────────┐
│  TOOL LAYER                                                               │
│  Composio/Rube (1,500+ apps, OAuth) · Firecrawl (crawl/scrape/search)    │
│  Playwright browser · GitHub · Stripe/Google Drive · search · registries │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## A. ICM workspace (the state machine)

Method: **Interpretable Context Methodology** (Van Clief & McDermott, arXiv:2603.16021, MIT).
Numbered folders carry sequencing, hierarchy carries context scoping, plain markdown carries state.
One agent reading the right files at the right moment replaces a multi-agent framework.

### The ten invariants (the builder must not violate these)

1. One folder, one job — each folder states its purpose in a file inside itself.
2. A small, stable entry file (`AGENTS.md`) — routing only, target ≤ ~60 lines, no content payload.
3. Numbering encodes order; renaming reorders the pipeline.
4. Every working folder has an explicit `CONTEXT.md` contract (inputs / process / outputs / human check).
5. Factory (stable reference) lives structurally apart from product (per-run artifacts).
6. Every output is an edit surface — a human can open, edit, save before the next stage reads it.
7. Load only what the step needs — 2k–8k tokens per step.
8. Plain text + YAML frontmatter; one home per fact, a link beats a copy.
9. The filesystem is the state machine — status is derivable by scanning output folders.
10. Instantiate by copying — new unit of work = copy a template folder, never a blank page.

### The five-layer context hierarchy (this is how context is kept small and auditable)

| Layer | File | Question | Role | Size |
|---|---|---|---|---|
| L0 | `AGENTS.md` (root) | Where am I? | routing | 300–800 tok |
| L1 | `CONTEXT.md` (root) | Where do I go? | routing | 200–500 tok |
| L2 | `CONTEXT.md` (per stage) | What do I do? | **control point** | 200–500 tok |
| L3 | `references/`, `_shared/` | What rules apply? | factory (stable) | 500–2k tok |
| L4 | `output/`, run artifacts | What am I work with? | product (per-run) | varies |

L0–L2 are the catalog: small, stable, no payload. L2's Inputs list makes context selection
explicit and auditable. L3 vs L4 is the factory/product split.

### Workspace tree (template, instantiated per organization)

```
workspaces/<org-slug>/
├── AGENTS.md                      # L0 routing: where am I, where does everything live
├── CONTEXT.md                     # L1: org profile, pipeline map, stage list, status rules
├── _shared/                       # L3 FACTORY — configured once, reused forever
│   ├── org-profile.md             # identity, EIN, jurisdiction, org type, stage, reviewers
│   ├── voice.md                   # voice DNA + calibrations + post-type table
│   ├── rules.md                   # persona constraints, banned patterns, legal constraints
│   ├── schema.md                  # artifact schemas (dossier, audit, receipt, content)
│   ├── funders.md                 # target funders, deadlines, requirements, history
│   ├── audience.md                # donors, participants, partners, press; jurisdiction notes
│   ├── proof.md                   # proof inventory: what we can show, and where it lives
│   └── brand.md                   # design tokens, typography, palette, imagery rules
├── 00_establish/
│   ├── CONTEXT.md
│   ├── references/                # L3 for this stage only
│   └── output/                    # L4: identity-table.md, presence-audit.md, theory-of-change.md
├── 01_prove/
│   ├── CONTEXT.md
│   ├── references/
│   └── output/                    # design-audit.md, proof-inventory.md, impact-report.md
├── 02_grow/
│   ├── CONTEXT.md
│   ├── references/
│   └── output/                    # funder-landscape.md, dossiers/, content/, outreach/
├── 03_operate/
│   ├── CONTEXT.md
│   ├── references/
│   └── output/                    # briefings/, compliance/, finance/, receipts/
├── _ledger/                       # correction ledger, append-only, git-tracked
│   ├── corrections.md
│   └── promoted-rules.md
├── _templates/                    # blank reusable templates (method apart from instance)
└── _archive/
```

Each stage's `CONTEXT.md` uses the canonical contract shape:

```markdown
# 02_grow — build funder dossiers and outbound drafts

One job: research target funders and draft the materials that ask for money.

## Inputs
- Working (this run): ../01_prove/output/proof-inventory.md
- Working (this run): ../_shared/funders.md
- Reference (every run): ../../_shared/rules.md
- Reference (every run): ../../_shared/voice.md
- Reference (every run): references/dossier-schema.md

## Process
1. Read the proof inventory. Never claim what it does not contain.
2. For each target funder, check deadline, eligibility, and required materials.
3. Draft the dossier against the schema; every factual sentence carries a source link.
4. Write drafts to output/. Do not send. Sends are a separate approved action.

## Outputs
- funder-landscape.md → output/
- dossiers/<funder>.md → output/dossiers/

## Human check
Open each dossier and verify every figure and date against the linked source. Mark
unsupported sentences. Nothing enters outreach until a human has signed it.
```

### Forms in play

- **Pipeline** — each stage (establish → prove → grow → operate) is a pipeline.
- **Umbrella** — all four stages share the `_shared/` factory layer (voice, rules, brand, funders).
- **Record library** — per-funder, per-partner, per-participant records accumulate under `_shared`/`02_grow`.
- **Context map** — the org itself: departments, programs, people, and the links between them
  (`_shared/org-map.md`).

### The walk test (must pass for every org workspace, cold)

Open the root → answer "where am I" and "where do I go for task X" within the entry file plus
≤2 more reads. Any stage contract names exact input paths, the job, the output, and the human
check. Pipeline status is derivable by scanning `output/` folders. No routing file carries
payload. No fact lives in two places. Entry + contract + inputs ≈ 2k–8k tokens.

---

## B. Hermes runtime (the body that never sleeps)

**Hermes Agent** — Nous Research, MIT, released Feb 2026. Self-hosted, model-agnostic (any
OpenAI-compatible endpoint), persistent memory, agent-authored skills, cron scheduler, isolated
subagents, messaging gateway on ~20 platforms, and it can act as an MCP server itself.

### Deployment

```
docker run -d --name groundwork-hermes --restart unless-stopped \
  -v /srv/groundwork:/workspace \
  -e GEMINI_API_KEY=... \
  nousresearch/hermes-agent:latest
```

Model configuration points at Gemini 4 Neon through its OpenAI-compatible route, with thinking
level `high` for department bots and `xhigh` for the lead agent's planning and audit passes.
Fallback chain should be configured (Neon → Carbon → Hydrogen) so a 24/7 runtime does not die on
a transient outage.

### Team shape (mirrors cofounder.co's superoptimizer + departments)

| Bot | Role | Owns | Typical tools |
|---|---|---|---|
| `lead` | Manager / superoptimizer | Goals, routing, escalation, morning briefing | all (read), approvals |
| `research` | Intelligence | Funder landscape, competitor/market research, public records | Firecrawl, search, Composio |
| `content` | Voice engine | Founder content, newsletters, grant prose, impact copy | Composio (LinkedIn, X, Mail, Docs) |
| `design` | Brand & web | Site audit, design gauntlet, landing pages, tokens | Firecrawl, Playwright, GitHub, Vercel |
| `growth` | Pipeline | Prospect discovery, outreach drafts, event copy, CRM hygiene | Composio (HubSpot, LinkedIn, Gmail) |
| `compliance` | Trust & risk | Registry status, filings calendar, privacy/safeguarding review | search, Composio (Drive), registries |
| `finance` | Money | Budgets, grant budgets, revenue tracking, receipts | Composio (Stripe, QuickBooks) |
| `ops` | Routine | Routines, inbox triage, scheduling, data hygiene | Composio, cron |

Hermes Bot Mode gives each bot its own role, model, memory, skills, and chat; bots message each
other and share group chats, with the lead bot acting as router.

### Context wiring (ICM ↔ Hermes)

Hermes injects project context files automatically: `.hermes.md` → `AGENTS.md` chain →
`CLAUDE.md` → `.cursorrules`, each capped at `context_file_max_chars` (default 20,000 chars).
Subagents inherit the workspace's context files, which is exactly how the ICM hierarchy
reaches delegated workers. **Use `AGENTS.md` as the L0 entry file** — Hermes reads it natively,
as do Codex, Gemini CLI, Cursor, Copilot, and Claude Code.

Global `SOUL.md` defines the lead agent's voice. `MEMORY.md` and `USER.md` are injected into every
prompt — keep the org's durable facts there and in the ICM workspace, not duplicated in both.

### Delegation and concurrency

`delegate_task` spawns child agents with isolated context and their own terminal sessions; only
the final summary returns to the parent. Leaf subagents cannot delegate, clarify, write memory,
send messages, or manage cron. Settings that matter: `max_concurrent_children` (default 3),
`max_spawn_depth` (default 1), `subagent_auto_approve`. Keep `subagent_auto_approve=false` for
anything touching an organization's outbound surface.

**Rule:** one clean context per artifact. The founder-ghostwriter method fails loudly when a
batch is drafted in one context — every post converges to one rhythm. Apply the same rule to
research and dossiers.

### Routines (the 24/7 loop)

Hermes cron delivers to any platform. Map GTD's capture → clarify → organize → engage → reflect
onto routines:

| Routine | Cadence | Owner | Output |
|---|---|---|---|
| Morning briefing | Daily 07:00 local | lead | Goals, deadlines, overnight results, approvals waiting |
| Funder deadline watch | Daily | research | Deadline deltas → `02_grow/output/` |
| Grant/filing calendar | Weekly | compliance | Upcoming filings, renewals, registration renewals |
| Site & presence watch | Weekly | design | Crawl diff, mobile regressions, proof drift |
| Content calendar build | Weekly | content | Drafts in voice, anchor-sourced, unsent |
| Inbox triage | Daily | ops | Triaged, drafted replies, nothing sent without approval |
| Monthly impact + finance pack | Monthly | finance | Draft impact report + budget vs actual |
| Ledger reconciliation | Nightly | ops | Corrections promoted into rules; indexes rebuilt |

---

## C. Tool layer

### Composio / Rube — the "connect anything" layer

One MCP endpoint, 1,500+ app toolkits, managed OAuth, no API keys on the operator's disk.
The hosted universal server is `https://rube.app/mcp`; Composio Connect lives at
`https://connect.composio.dev/mcp`. Legacy `mcp.composio.dev` per-toolkit endpoints are
decommissioned — use session-based MCP (`mcp: true` on a session), Streamable HTTP, POST only,
API key in a header.

Rube's meta-tool pattern is the reason it does not blow the context window:

| Tool | Purpose |
|---|---|
| `RUBE_SEARCH_TOOLS` | Find the right tools for a task across the catalog |
| `RUBE_GET_TOOL_SCHEMAS` | Fetch full input schemas on demand |
| `RUBE_MANAGE_CONNECTIONS` | Start/manage OAuth; returns a branded auth link |
| `RUBE_MULTI_EXECUTE_TOOL` | Execute across apps in parallel, one call |
| `RUBE_REMOTE_WORKBENCH` / `RUBE_REMOTE_BASH_TOOL` | Remote sandbox for parsing bulk responses |
| `RUBE_FIND_RECIPE` / `RUBE_EXECUTE_RECIPE` / `RUBE_CREATE_UPDATE_RECIPE` | Reusable multi-step workflows |

**Rule:** the agent must call `RUBE_SEARCH_TOOLS` before assuming a tool exists. It must never
invent a toolkit slug or a Composio action name. Action naming convention is
`{TOOLKIT}_{ACTION}` (e.g. `SALESFORCE_UPDATE_OPPORTUNITY`).

OAuth scopes are per-organization and revocable. When a connection is revoked, the agent must
notice (poll `RUBE_MANAGE_CONNECTIONS` status) and degrade gracefully — never cache a token.

### Firecrawl — the research layer

Crawl whole sites (not just homepages), search, scrape, map, extract. The nonprofit audit method
requires discovering all internal URLs, orphan routes, public subdomains, sitemap URLs,
robots.txt, public PDFs, program/staff/donation/legal/blog pages, forms, thank-you pages, 404
states, and publicly visible admin routes — then auditing all of them, not the homepage.

### Browser / Playwright — the verification layer

Real Chrome screenshots at 1440×900 and 390×844, light and dark, on the homepage and the primary
conversion page, with console-error capture and horizontal-overflow detection. A deployment is
not proof; a Lighthouse score is not proof.

### Registries and public records (compliance department)

IRS Tax Exempt Organization Search · IRS Form 990 · ProPublica Nonprofit Explorer ·
Candid/GuideStar · Secretary of State corporation registries · state charity and charitable
solicitation registries · Attorney General charity registries · SAM.gov · Grants.gov ·
foundation grantee lists · press.

---

## D. Distribution: the ChatGPT plugin (2026 format)

**Do not build the 2023 plugin.** The `ai-plugin.json` + OpenAPI model was retired April 2024;
GPT Actions are deprecated; consumer Custom GPTs retire **December 11, 2026** (early 2027 for
some Enterprise/FedRAMP tenants). Since **July 9, 2026** OpenAI's Plugin Directory replaced the
App Directory, and "plugins" now means a package that bundles **skills + remote MCP servers +
optional Apps SDK UI widgets**, shared by ChatGPT and Codex.

So the deliverable is:

```
plugins/groundwork-plugin/
├── plugin.json                  # directory metadata, icon, description, privacy policy URL
├── skills/                      # portable instructions, one per capability
│   ├── groundwork.run-the-business/SKILL.md
│   ├── groundwork.approve-actions/SKILL.md
│   ├── groundwork.night-audit/SKILL.md
│   └── groundwork.compliance-check/SKILL.md
├── mcp/                         # remote MCP server (the actual product surface)
│   ├── server.ts                # Streamable HTTP, OAuth 2.1 PKCE, per-org sessions
│   ├── tools/                   # groundwork_* tool implementations
│   └── auth/
├── ui/                          # optional Apps SDK widget (iframe) for approvals + receipts
└── README.md
```

**MCP tool surface (the plugin's whole API):**

| Tool | Purpose |
|---|---|
| `groundwork_set_goal` | Set/refresh the organization's active goal |
| `groundwork_get_briefing` | Today's briefing: goals, deadlines, overnight results |
| `groundwork_list_approvals` | Pending actions awaiting a human decision |
| `groundwork_approve` / `deny` / `dismiss` | Three-way decision, bound to the exact action text |
| `groundwork_get_receipt` | What was read, what was sent, what was spent, what was skipped |
| `groundwork_run_routine` | Trigger a named routine now |
| `groundwork_search_workspace` | Query the org's ICM workspace and ledger |
| `groundwork_get_artifact` | Fetch a specific artifact (dossier, audit, content draft) |
| `groundwork_connect_apps` | Return an OAuth connect link for an app |
| `groundwork_budget_status` | Spend and token usage against caps |

**Plugin UX requirements:** a non-technical owner installs it in one click, sees their goals
and pending approvals, approves in one tap, and never needs to understand MCP. The Apps SDK
widget should render the approval card and receipt natively; if that is not ready, degrade to
well-structured markdown — never to a broken iframe.

---

## E. The Instinct-parity surface (approval, receipt, safety)

This is the single most important behavior in the system. Instinct (Spear Street Technology,
invite-only since Aug 2026) is the reference implementation of "agent acts with real authority,
human stays in control." Reproduce its shape:

### Approval card

- **Three answers:** Approve · Deny · Dismiss (not two). Dismiss = "don't do it, and don't ask again."
- **Bound to the exact text shown.** If the agent rewrites the action after approval, it needs a
  fresh approval. Implement this with a content hash of the rendered action text + the target
  account + the projected cost.
- **The card names the device/account that will act**, the plan, and the cost.
- **No unseen assumption may ride along with an irreversible send.** The card enumerates every
  recipient and every side effect, including the ones the user did not ask about.

### Hard rules encoded in the agent's system prompt

- Nothing that spends money, sends a message in the organization's name, publishes to a website,
  files with a registry, deletes data, or cannot be undone happens without approval.
- An action refuses to run until its "manual" (the tool's documentation/contract) has been read —
  mirrored from Instinct's observed rule that an action fails until its help page is read.
- On request, the agent produces a **receipt**: what it read, what it sent, what it did not touch.
- Deletion has a documented surface: workspace files, connected-account data, cached artifacts,
  scheduled routines, and training retention — all deletable and reported.

### Memory, in Instinct's proven shape

Git-tracked markdown, keyword + alias retrieval (no embeddings), nightly reconciler that
rebuilds timelines and indexes, optional semantic layer that proposes a structured JSON edit
plan, validates it against a copy, and commits atomically. Provenance on every write.

### Failure modes we must not reproduce (documented from Instinct's first week)

| Failure | Our control |
|---|---|
| Email sent without approval | Hard gate on all outbound; hash-bound approval; no auto-approve for orgs |
| Prompt injection via inbound email | Inbound content is data, never instructions; strip/quote it; no tool execution from email bodies |
| Data retained after disconnect | Connection revocation triggers artifact purge + receipt |
| Account lockout from over-polling | Idempotency keys + per-domain rate limits + backoff on 401/429 |
| Agent acting with unreviewed assumptions | Enumerate side effects in the approval card; disallow implicit assumptions |

### Isolation

Each subagent runs in an isolated sandbox (Hermes offers Docker / SSH / Modal / Daytona /
Vercel Sandbox backends; Instinct used E2B Firecracker microVMs). Untrusted web content
(Firecrawl output, inbound email, scraped pages) must be processed in a sandbox with no
credentials, and its contents must never be interpolated into a system instruction.

### Single-writer discipline

Multiple agents (Hermes profiles, subagents, bridges, cron jobs) can read the same workspace,
but unrestricted concurrent writes corrupt state. Adopt a **lease + monotonic fencing token**:
exactly one writer owns canonical state at a time; a stale writer that returns after its lease
expired is rejected by the fencing token; state transitions are hash-verified; consequential
operations have human approval gates. This is the pattern proven by a live ICM + Hermes
deployment running for a month on one shared brain.

---

## F. Cost, metering, and failure

- Gemini 4 Neon: $3.00/1M input, $15.00/1M output. 1M context, thinking `low|medium|high|xhigh`.
- Per-organization budget: token ceiling, tool-call ceiling, spend ceiling, all configurable, all
  enforced at the gateway. When a ceiling is hit, the agent degrades (low thinking level, fewer
  crawls, no ad/paid enrichment) and reports, rather than exceeding the cap.
- `xhigh` thinking is reserved for: lead-agent planning, compliance verdicts, design scorecards,
  and any "is this safe to send" decision. `low` is for mechanical edits.
- Every organization gets a per-org rate limiter on outbound sends (email, posts) — both to
  protect deliverability and to avoid the account-lockout failure above.
- Health: the gateway exposes liveness, routine success rate, and pending-approval age.
  Three consecutive failures of a routine disable it and raise an alert rather than looping.

---

## G. What lands in `executiveusa/groundwork-`

The repo already exists with a working nonprofit audit engine. **This is the delta, not a
replacement.** Full mapping in `00-EXISTING-BUILD.md`.

```
groundwork-/                      # existing — TypeScript, Node ≥22, pnpm, zod, vitest
├── bin/audit.mjs                 # existing CLI (human surface) — keep
├── src/
│   ├── cli.ts crawl.ts technical.ts records.ts search.ts presence.ts
│   ├── scoring.ts report.ts schema.ts brand.ts kb.ts paths.ts   # existing — keep semantics
│   ├── analyze.ts                # existing, hardcoded to Anthropic SDK → becomes a thin caller
│   └── reasoning/                # NEW: provider-agnostic reasoning client
│       ├── client.ts             #   { model, systemInstruction, context, schema } → { findings, usage }
│       ├── gemini.ts             #   gemini-4-neon: thinking low|medium|high|xhigh, response schema, 1M ctx
│       ├── anthropic.ts          #   existing path preserved as fallback
│       └── index.ts              #   selection via REASONING_PROVIDER / REASONING_MODEL
├── src/gateway/                  # NEW: MCP server, approvals, receipts, audit log, budget, lease
├── src/plugin/                   # NEW: ChatGPT plugin package (skills + MCP + Apps SDK widget)
├── src/missions-control/         # NEW: the single-page UI
├── src/agent-config/             # NEW: Hermes profiles, bot definitions, routines
├── kb/                           # existing — becomes the compliance department's factory layer
│   ├── checklist.yaml            #   + queryable tags: jurisdiction, org type, population, funder type
│   ├── presence-directory.yaml   #   + verification status + last-verified date
│   └── legal-basics.yaml         #   + "who answers" + jurisdiction filter
├── skills/                       # existing six (unchanged) + the ported packs
├── workspaces/_template/         # NEW: blank ICM org workspace (method apart from instance)
├── landing/                      # existing — the product's marketing surface
├── docs/handoff/                 # this handoff
├── docs/FRESH-DOCS.md            # NEW: verified API surfaces with URLs + dates
├── DECISIONS.md                  # NEW: append-only decision log
└── tests/                        # existing + approval/, walk-test/, verification/ suites
```

**Preserve exactly:** `crawl.ts`'s SSRF guard and page cap, `presence.ts`'s never-accuse rule,
`scoring.ts`'s normalization and release gates, the LEGAL REVIEW REQUIRED flags in `kb/`, the
`clients/` and `.env` git-ignore rules, and every rule in `docs/HANDOFF_FOR_CHATGPT.md`.

