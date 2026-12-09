# 01 — The Brief: Outcome and End Product

## The one-sentence outcome

> A nonprofit or small business owner points one AI agent at a repo, and within one command that agent becomes a 24/7 operating team that researches, writes, designs, audits compliance, finds funders, and runs the daily business — with a single click to connect their real accounts, and a human approval card before anything consequential leaves the building.

## Why this exists

`cofounder.co` proved a market: an agent-orchestration platform where a single founder runs a
whole company — engineering, sales, marketing, design, ops, finance — with a "superoptimizer"
manager delegating across departments, working 24/7 against a goal, and asking approval before
risky actions. It is aimed at technical founders with a software product, priced $120+/month,
and it deliberately does **not** build the product for you ([proof.co review, 2026](https://preuve.ai/blog/cofounder-co-review)).

That leaves the largest underserved segment with the least tooling:

- **Nonprofits and small organizations** run on a different clock than startups. They do not
  need a Supabase project and a Vercel deploy; they need a credible website, a grant-ready
  record, a founder voice that sounds like them, a donor pipeline, a compliance posture, and
  someone doing the admin at 2am. They are usually one to five people with no "ops" hire.
- **The owner is non-technical.** "Simple on the outside" is not a nice-to-have; it is the
  difference between a tool they adopt and a tool they abandon.
- **Trust is the product.** A nonprofit that overstates its impact or its tax status loses
  funding permanently. The system's credibility rules are a feature, not a constraint we
  tolerate for convenience.

## The end product, described as a user experiences it

**Step 0 — install.** One command on a server (or a one-click template):

```
git clone https://github.com/executiveusa/groundwork && cd groundwork && ./groundwork up
```

**Step 1 — tell it who you are.** A short questionnaire (name, mission, URL, org type,
jurisdiction, stage, who reviews, what must never be published). Answers populate the
workspace's factory layer — voice, rules, schema — once, so every later run inherits them.

**Step 2 — connect your accounts.** A single "Connect apps" action opens an OAuth link
(Composio/Rube): Gmail, Calendar, Drive, Stripe, Slack, LinkedIn, Meta, X, Notion, HubSpot,
Airtable, QuickBooks, and 1,500+ others. No keys to paste, no per-app config. Connected
accounts are per-organization and revocable from a dashboard.

**Step 3 — meet the team.** The Hermes agent introduces itself and its departments. Not a
dashboard of features — a conversation:

> "Good morning. You have 3 grant deadlines in 60 days, 1 unclaimed nonprofit registry
> record, and last week's site traffic fell 22%. I can start with the registry fix. Say go."

**Step 4 — it works while you sleep.** Overnight: the research bot finished a competitive and
funding landscape; the content bot drafted six posts in your voice, each with a source anchor;
the compliance bot found a state charity registration gap and drafted the filing checklist;
the design bot re-crawled your site and flagged three mobile overflow bugs. Nothing was sent.
Everything is queued for approval in the morning.

**Step 5 — approve, and it ships.** An approval card shows the exact text of what will be sent
or published, which account sends it, and what it will cost. Approve / Deny / Dismiss — three
answers, like Instinct. Approve it and it goes out; ask for a receipt and it tells you exactly
what it read, what it sent, and what it did not touch.

**Step 6 — it gets better.** Corrections compound. Every edit you make to a draft becomes a
rule in that organization's ledger, and the next draft is measurably closer to your taste.
After a month the system knows your voice, your funders, your compliance posture, and your
posting cadence without being re-taught.

## Deliverables the builder must ship

| # | Deliverable | Definition of success |
|---|---|---|
| D1 | **ICM workspace** (per organization) | Numbered stage folders, `CONTEXT.md` per stage, L0–L4 hierarchy, factory/product split, walk test passes cold. |
| D2 | **Hermes runtime** on a VPS | One always-on agent + named department bots, cron-driven routines, isolated subagents, persistent memory, no laptop dependency. |
| D3 | **Tool layer** | Composio/Rube for OAuth'd apps, Firecrawl for site research, Playwright/browser for verification, GitHub for repos. |
| D4 | **ChatGPT plugin** (2026 format) | A publishable plugin bundling skills + remote MCP server + optional Apps SDK widget; installable by a non-technical owner in one click. |
| D5 | **Approval + receipt surface** | Three-way approval card bound to exact text, cost preview, audit log, one-tap receipt. |
| D6 | **Mission Control UI** | One page: goals, pending approvals, tonight's work, org health. Not a suite of dashboards. |
| D7 | **Nonprofit compliance + trust engine** | Verification taxonomy, public-record research, grant-readiness audit, safeguarding/privacy flags, no-fabrication enforcement. |
| D8 | **Voice engine** | The founder-ghostwriter method, generalized: facts layer, voice corpus, rules layer, gates A–E, cold adversarial review, feedback ledger. |
| D9 | **Design engine** | Collins-level audit + Top-1% gauntlet: real-browser screenshots, 0–10 scorecard, 9.0 release bar, subtraction loop. |
| D10 | **Onboarding** | `./groundwork up` → questionnaire → OAuth connect → first working goal in under 15 minutes. |

## Success metrics for the product (what "good" looks like in 90 days)

- Time-to-first-value: new org sees a completed, useful artifact within 15 minutes of install.
- Zero unapproved outbound actions. This is a hard invariant, not a metric.
- Zero fabricated facts in published output. Hard invariant.
- Weekly active organizations that approve at least one agent action per week.
- Human correction rate trending down per organization (the ledger working).
- A non-technical owner can describe what the system did without using the word "agent".

## Non-goals (say no to these)

- **Not a SaaS dashboard product.** If a screen can be a conversation or a file, it is.
- **Not a payment processor.** Stripe via OAuth, not our own rails.
- **Not a fundraise bot.** It finds opportunities, prepares dossiers, drafts applications — a human
  signs. Legal/ethical review always gates anything that touches money.
- **Not a replacement for legal, accounting, or tax advice.** It flags, researches, drafts, and
  escalates to a qualified human. Never asserts compliance it cannot verify.
- **Not a social-media spam engine.** No mass DMs, no scraped bulk email, no fake personas.
- **Not a multi-tenant cloud SaaS in v1.** Self-hosted per organization, or Hermes Cloud. Multi-tenancy
  introduces isolation, billing, and compliance problems that are out of scope for v1.
- **Not a chatbot.** It must hold a goal, run unattended, and come back with finished work.

## Vocabulary (use these words consistently in code, docs, and UI)

| Term | Meaning |
|---|---|
| **Organization** | The nonprofit or small business using the system. The unit of tenancy. |
| **Goal** | A measurable business outcome the organization sets. The system's unit of work. |
| **Department** | A persistent specialist agent (Research, Content, Design, Growth, Compliance, Ops, Finance, Comms). Mirrors cofounder.co's department model. |
| **Routine** | A scheduled, recurring job owned by a department (GTD-style: daily, weekly, seasonal). |
| **Workspace** | The ICM folder for one organization. Everything the agent knows lives here. |
| **Factory** | Stable reference material in the workspace: voice, rules, schema, brand, funders. |
| **Product** | Per-run artifacts: research, drafts, audits, receipts. |
| **Ledger** | The append-only record of human corrections, promoted into rules. |
| **Gate** | A human check between stages. Hard gates block; soft gates warn. |
| **Receipt** | A report of what was read, sent, spent, and skipped for a given action. |
