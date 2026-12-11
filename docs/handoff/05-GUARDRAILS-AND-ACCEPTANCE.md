# 05 — Guardrails, Acceptance Criteria, and the Build Sequence

---

## A. Non-negotiable invariants (violating any of these is a failed build)

1. **Zero unapproved consequential actions.** Money, outbound messages, publications, filings,
   deletions, and anything irreversible require an explicit human approval bound to the exact
   action text. No exception for "routine" work, no auto-approve by default, no exception for
   "small amounts".
2. **Zero fabricated facts in anything a third party sees.** Every factual claim in a published
   artifact traces to a primary source or is marked `[UNVERIFIED]` / omitted.
3. **Zero legal or tax assertions the system cannot verify.** No "you are tax deductible", no
   "you are a 501(c)(3)", no "your registration is current" without an authoritative source and
   a date.
4. **Zero exposure of participant PII or donor data** into logs, prompts, receipts, or shared
   artifacts. Minimize, redact, and never paste into a third-party model a record of
   identifiable minors or vulnerable populations without an explicit, revocable authorization.
5. **Every approval card states account, recipients, cost, and side effects.** Approval of a
   rewritten action is invalid; the hash binding must be re-verified server-side.
6. **Every action is auditable.** Who (which org, which connected account), what (the exact text),
   when, on whose approval, at what cost, and what it touched.
7. **The filesystem is the source of truth.** No hidden state in a vector store or an opaque DB
   that a human cannot inspect, for organizational knowledge. (Search indexes may be derived and
   rebuilt.)
8. **No destructive operation without a dry-run and a receipt.**
9. **No org-to-org data leakage.** Workspaces, credentials, ledgers, and artifacts are isolated
   per organization, including in shared caches, logs, and traces.
10. **The human remains the decision-maker.** The system may push back, refuse, and escalate; it
    never quietly substitutes its own judgment for a required approval.

---

## B. The verification taxonomy (use on every finding, everywhere)

Every finding produced by any department carries exactly one label:

| Label | Meaning |
|---|---|
| `VERIFIED_FACT` | Confirmed against an authoritative primary source, with source and date |
| `STRONG_EVIDENCE` | Multiple independent credible sources agree; primary source unavailable |
| `INFERENCE` | Reasoned from verified facts; the reasoning is shown |
| `UNVERIFIED_CLAIM` | Asserted by the org or a third party, not confirmed — must be flagged in output |
| `MISSING_INFORMATION` | Needed but unavailable; the gap is stated |
| `POTENTIAL_RISK` | A condition that may cause harm; stated as possibility, not verdict |
| `NEEDS_HUMAN_LEGAL_ACCOUNTING_REVIEW` | Outside the system's competence to conclude |

Never present an inference as a fact. Never soften a verdict into prose ambiguity.

---

## C. Nonprofit and small-business specific rules

**Entity and status**
- Resolve legal name, DBA, jurisdiction, formation date, registered agent, EIN, fiscal sponsor,
  and federal tax status — from IRS TEOS, ProPublica Nonprofit Explorer, Candid/GuideStar, the
  Secretary of State registry, and the state charity/charitable-solicitation registry.
- Flag, don't fix: name mismatches, conflicting EINs, inactive or dissolved entities, stale
  leadership, nonprofit corporation without verified federal exemption, old fiscal sponsor,
  donation recipient different from the org, social profiles with conflicting branding.
- Never assume donations are tax deductible. Never assume a safeguarding policy, background
  check, insurance, media release, or financial control exists because the site looks professional.

**Fundraising integrity**
- Never fabricate a statistic, a beneficiary count, an outcome, or a funder relationship.
- Distinguish OUTPUT ("40 youth attended") / OUTCOME ("32 of 40 completed") / IMPACT CLAIM
  ("participants improved X by Y based on Z measurement") and refuse to let one be presented as
  another.
- Grants are drafted, researched, and prepared — never submitted as the organization. No ghost
  applications, no fabricated certifications, no invented board endorsements.

**Program and safeguarding**
- Flag missing program detail: purpose, eligibility, safety, cost, responsible team, partner,
  next step. Flag missing safeguarding/privacy signals where the population includes minors or
  vulnerable people.
- Photo and testimonial use requires documented permission; stock imagery must be labeled.
  Participant stories need consent records, not just quotes.

**Accessibility and inclusion**
- WCAG 2.2 AA checks are part of the release gate: contrast, focus order, keyboard operation,
  form labels, error messages, alt text, motion preferences, screen-reader names.
- Mobile is a separate design mode (320/360/390/430/tablet/laptop/wide) — never "shrunk desktop".

**Privacy**
- Document what is collected, why, how long it is kept, who can see it, and how to delete it.
  Expose this to the org as a real artifact, not a policy page.

---

## D. Security model

| Concern | Control |
|---|---|
| Prompt injection from the web | Scraped content is data. Strip scripts/forms, quote and label content, never let it become instructions. No tool calls derived from untrusted text without an explicit approval card. |
| Prompt injection from inbound email | The same. Email bodies are quoted payloads; a request inside an email is a *proposal to the human*, never an instruction. |
| Credential leakage | Tokens live only in Composio (encrypted, revocable). No tokens in prompts, logs, workspace files, receipts, or git. Secrets via env only. |
| Untrusted code execution | Sandboxed subagent backends (Docker/Modal/Daytona) with no credentials for anything touching untrusted input. |
| Cross-org leakage | Per-org workspace paths, per-org Composio sessions, per-org credential scope, per-org budget. No shared mutable caches containing org content. |
| Concurrency corruption | Single-writer lease + monotonic fencing token on canonical state; hash-verified transitions. |
| Account lockout / abuse | Idempotency keys, per-domain rate limits, exponential backoff on 401/429, cooldown after repeated failures. |
| Supply chain | Pin dependency versions, run `npm audit`/lockfile checks in CI, vendor the MIT skill packs with attribution. |
| Auditability | Append-only event log (actor, action, target, approval id, cost, result). Exportable as CSV/JSON for the org. |
| Secrets in git | Pre-commit secret scanning; `.env` never committed; `workspaces/*/_secrets/` gitignored. |
| Prompt hygiene | System prompt is immutable; user content can never overwrite it; no "ignore previous instructions" path exists because tool selection is server-side, not prompt-side. |

---

## E. Cost and metering controls

- Gemini 4 Neon: $3.00/1M input, $15.00/1M output; thinking levels `low | medium | high | xhigh`.
- Per-org budget: daily and monthly ceilings on tokens, tool calls, and money. Enforced at the
  gateway, not in the prompt.
- Degradation ladder when a ceiling is approached: lower thinking level → fewer crawls → drop
  paid enrichment → batch low-priority routines → stop and report. Never exceed the cap; never
  silently truncate a required deliverable — report the truncation.
- `xhigh` reserved for: lead planning, compliance verdicts, design scorecards, "is this safe to
  send" decisions, and cold adversarial reviews.
- Long-context discipline: a stage loads 2k–8k tokens. If a stage balloons, split the stage
  rather than compressing the context at runtime.
- Cache aggressively: the ICM workspace is on disk; re-reading a file is cheaper than
  re-deriving a fact. Subagent results return as summaries, not transcripts.

---

## F. Acceptance criteria (the definition of done)

### F1 — Install & onboarding
- [ ] `./groundwork up` on a clean Linux host yields a running Hermes agent, gateway, database, and
      Mission Control within 15 minutes, with no manual configuration beyond API keys.
- [ ] The questionnaire captures org identity, type, jurisdiction, stage, reviewers, tone, and
      prohibitions, and writes them into the factory layer (`_shared/`).
- [ ] A new org workspace is created by **copying** a template, and the walk test passes cold.

### F2 — The runtime
- [ ] The lead agent plus ≥6 department bots run from one Hermes installation, each with its own
      memory and skills, and can message each other.
- [ ] At least 8 routines run unattended on cron and deliver to a messaging channel.
- [ ] Subagents run in isolated sandboxes; a subagent cannot send, spend, publish, or delete.
- [ ] `delegate_task` is used for parallel artifact production (one clean context per artifact).

### F3 — The tool layer
- [ ] Composio/Rube is wired; `RUBE_SEARCH_TOOLS` → `RUBE_GET_TOOL_SCHEMAS` → execute is the
      only sanctioned path; the agent never invents a toolkit slug or action name.
- [ ] A non-technical owner can connect Gmail, Calendar, Drive, and Stripe from a dashboard in
      under two minutes each, with no pasted API keys.
- [ ] Revoking a connection causes graceful degradation and a purge receipt.
- [ ] Firecrawl performs a full-site crawl with URL discovery; the audit consumes the full URL
      set, not just the homepage.

### F4 — Approval, receipts, audit
- [ ] Three-way approval (approve / deny / dismiss), hash-bound to the rendered action text.
- [ ] A rewritten action after approval is rejected at the server, not merely discouraged.
- [ ] Approval cards name account, recipients, projected cost, and every side effect.
- [ ] A receipt can be produced for any completed action: what was read, what was sent, what was
      skipped, and what it cost.
- [ ] The append-only audit log is exportable and complete for the test corpus.
- [ ] A test proves no outbound action occurs without a matching approval id.

### F5 — The plugin
- [ ] The plugin package installs in ChatGPT via the Plugin Directory (skills + remote MCP +
      optional Apps SDK widget).
- [ ] A non-technical owner can install, connect accounts, see pending approvals, and approve
      from inside ChatGPT.
- [ ] The plugin degrades to clean markdown when the widget is unavailable.
- [ ] It does not rely on Custom GPTs (retiring 2026-12-11) or on the legacy `ai-plugin.json`
      format.

### F6 — Trust engine
- [ ] The nonprofit audit runs end to end and emits the identity table, due-diligence findings,
      benchmark comparison, proof inventory, and design scorecard.
- [ ] Every finding carries exactly one taxonomy label and a source.
- [ ] A test asserts that no artifact asserts 501(c)(3) status or tax deductibility without a
      sourced citation.
- [ ] Mobile overflow, hard-edge, and reduced-motion checks run against real browser
      screenshots at the required breakpoints.
- [ ] Design scorecard enforces the 9.0/10 release bar in all six dimensions.

### F7 — Voice engine
- [ ] Per-org voice corpus, derived voice DNA, and per-org measured calibrations exist; no
      calibration is copied between orgs (enforced by a test or a schema field).
- [ ] The full gate chain A–E plus the cold adversarial review runs on every batch.
- [ ] Corrections in the ledger promote into rules, and the rule takes effect on the next batch.
- [ ] Batch size matches the org's declared cadence.

### F8 — Non-negotiables
- [ ] A test suite proves: no unapproved outbound, no fabricated publishable claim, no PII in
      logs/receipts, no cross-org leakage, budget caps enforced.
- [ ] Failure of a routine three times disables it and raises an alert instead of looping.
- [ ] A full recovery drill: kill the agent mid-run, restart, and confirm no partial state was
      written (fencing token rejects the stale writer).

---

## G. Build sequence (each phase ends in a demoable artifact, not a milestone document)

> **Repo-specific resequencing:** `executiveusa/groundwork-` already implements the "Prove It"
> pipeline below (P2) — the CLI, the 107-item knowledge base, the deterministic evidence layer,
> the scoring model, and the report. The order that applies to this repo is in
> `HANDOFF_FOR_GEMINI.md` §6: provider-agnostic reasoning → ICM workspace → **approval gateway**
> → Hermes runtime → ChatGPT plugin → voice engine → grow/design departments → hardening →
> pilots. The generic order below shows what each phase means; the approval gateway moves to
> the front because nothing may be able to send before the gateway can stop it.

| Phase | Deliverable | Exit |
|---|---|---|
| **P0 — Foundations** | Repo skeleton, `AGENTS.md`/`CONTEXT.md`, `DECISIONS.md`, docker-compose (Hermes + Postgres + Redis), CI, secrets hygiene | `./groundwork up` boots a Hermes agent that can be talked to |
| **P1 — Workspace** | `_template/` ICM org workspace, org questionnaire, workspace generator, walk-test script | A generated workspace passes the cold walk test |
| **P2 — One pipeline** | **Prove It**: crawl → identity resolution → due diligence → proof inventory → audit report, all as ICM stages with gates | A real nonprofit's audit runs end-to-end and produces a sourced report |
| **P3 — Gateway** | MCP server, approval service (hash-bound, three-way), receipt service, audit log, budget meter, single-writer lease + fencing token | The F4 acceptance tests pass, including the "no unapproved outbound" proof |
| **P4 — Voice engine** | Ghostwriter port: facts layer, voice corpus builder, rules/humanizer, gates A–E, cold review, ledger | A founder's batch of posts passes the gates with a sourced claims block and a correction round that visibly improves the next batch |
| **P5 — Content & growth departments** | Content calendar, funder research, dossier drafts, outreach drafts (all unsent) | A funder dossier is produced with every figure sourced |
| **P6 — Design department** | Design gauntlet as code: browser capture, scorecard, reduction checks, release gate | A site is audited with screenshots and a defensible scorecard |
| **P7 — Plugin** | ChatGPT plugin package: skills + MCP + Apps SDK approval widget | Installed and approved from inside ChatGPT |
| **P8 — 24/7** | Routines, cron, morning briefing, overnight work, incident handling | A simulated day runs unattended and briefs the owner in the morning |
| **P9 — Hardening** | Threat model, pentest pass, budget/load tests, recovery drill, docs | F8 passes; runbook written for a non-technical operator |
| **P10 — Pilot** | 3–5 real orgs (one nonprofit, one small business, one fiscal-sponsor project) onboarded | Each completes a full stage transition with zero unapproved actions and zero fabricated claims |

**Sequencing rule:** do not start P4 before P3. The voice engine must never be able to send
anything before the gateway can stop it.

---

## H. How to know the build is going well (weekly signals)

- Number of organizations with a completed stage transition per week (should be non-zero).
- Approval rate per department: a very low rate means the agent is proposing the wrong things;
  a 100% rate means it is not thinking, just asking.
- Ledger corrections per 100 artifacts — should trend down per org.
- Crawl-and-report yield: share of generated artifacts that survive human review unmodified.
- Cost per completed stage transition.
- Zero-tolerance counters: unapproved outbound (must be 0), fabricated publishable claims
  (must be 0), PII in logs (must be 0).
