# 02 — Reverse-Engineering cofounder.co

## What cofounder.co is (verified, Dec 2026)

**The General Intelligence Company of New York** (GIC Technologies, Inc.), founded January 2025
by Andrew Pignanelli and Abhishyant Khare. Product: an agent-orchestration platform where a
customer brings their own agent (Claude, ChatGPT, Codex, Cursor) and drives it through an MCP
server or CLI. From $40–$120/month per company; Pro tier from $120/mo, Team $100/seat on waitlist.
A 7-day free trial; enterprise features (SOC 2, multiplayer) were "coming soon" as of late 2026.

Sources: [cofounder.co](https://cofounder.co/), [Cofounder 2 launch post](https://cofounder.co/resources/introducing-cofounder-2),
[Supabase customer story](https://supabase.com/customers/cofounder.md), [preuve.ai review](https://preuve.ai/blog/cofounder-co-review),
[Pancake comparison](https://pancake.ai/blog/pancake-vs-cofounder-co), [alternatives roundup](https://pancake.ai/blog/cofounder-co-alternatives).

## The operating model (the thing worth copying)

### 1. Superoptimizer / manager agent over departments
Cofounder 2 is built around a **superoptimizer** — a manager agent that delegates work across
**engineering, sales, marketing, ops, design** (finance and support also appear in their
positioning). Agents plan with each other, escalate to each other, and escalate to the human
at the top. The human talks to exactly one agent — the manager.

> This maps 1:1 onto our design: one **Hermes lead agent** (the manager) owning goals, plus
> **named department bots** that persist, each with its own memory, skills, and routines.

### 2. Goal-driven, 24/7, "good morning" surface
You set a goal; Cofounder works out how to hit it, then does the work — running ads, posting
to social, building apps, reaching out to customers — around the clock, after you signed off.
Its dashboard opens with "Good morning" and a status line ("Units sold").

> Copy: the morning briefing, the goal-driven entry point, and the "it kept working while you
> slept" loop. This is the emotional core of the product.

### 3. Three stages of business maturity
Their own roadmap is organized as **Launch → Grow → Operate**:

| Stage | What it covers (from their docs and reviews) |
|---|---|
| Launch | Positioning, brand identity, marketing website, launch content; company naming; domains |
| Grow | Customer research, prospect discovery, email outreach, marketing, newsletters |
| Operate | LLC incorporation, product analytics, customer support, recurring workflows |

> Copy the **staged** mental model, renamed for our audience below. Do not copy their stage
> names — "Launch/Grow/Operate" is software-startup vocabulary, not nonprofit vocabulary.

### 4. One infrastructure story, not a DevOps product
They provision Supabase (Postgres/Auth/Storage/Realtime), GitHub, and Vercel per customer and
wire them together. Managed Google Ads, Stripe setup, domains, secrets, email hosting.

> Copy the *spirit*: the organization should not have to assemble infra before it can use the
> product. For nonprofits the equivalent is: a site, a domain, an email address, a payments
> account, and a forms intake. Everything else is optional and connected via OAuth later.

### 5. Approval on risky actions
Every review of Cofounder agrees on one point: it asks for approval before actions it treats as
risky (sending messages, spending, publishing). That is the trust mechanism, and it is the
mechanism we must reproduce exactly.

### 6. Surface area
Homepage, web app, dashboard, MCP server, CLI. It is usable from an agent the customer already
has. It imports company context from ChatGPT or Claude.

> Copy: **MCP-first**. Our product must be a remote MCP server plus a plugin, not a web app
> people log into. If it only works inside our own dashboard, we have built a SaaS, not the
> thing they asked for.

### 7. Pricing shape
Per-organization subscription, usage credits, add-ons (ads, incorporation).

> Copy the shape: per-organization, flat, with usage metered. Nonprofit pricing should be
> subsidized — but the *meter* must exist so the 24/7 runtime does not become an unbounded bill.

## What we deliberately do NOT copy

| cofounder.co trait | Why we skip it |
|---|---|
| Builds for software products (code, deploy, Supabase) | Our users sell outcomes, programs, and services. Most have no product to ship. |
| LLC incorporation | Nonprofits need 501(c)(3)/fiscal sponsor/charity registration, not incorporation. Different legal surface, higher stakes. |
| Ads management | Nonprofit ad spend is small, restricted, and reputationally sensitive. Not v1. |
| Automatic outbound email campaigns | Deliverability and legal exposure (CAN-SPAM, state laws) plus reputational risk for nonprofits. Human approval per send, always. |
| Autonomous brand/website generation without approval | A nonprofit's public site is its funder-facing proof. It gets gated, always. |
| "Bring your own agent" as the only entry | Our users are non-technical. We ship the agent, tuned, and expose it via MCP/plugin so an advanced user *can* point their own agent at it. |
| The pure "manager agent" pattern with no file visibility | Users need to see and edit what the system produced. We use ICM: state is files on disk, human-readable. |

## The nonprofit / small-business translation of the stage model

| Our stage | Trigger | What the system does | Exit gate |
|---|---|---|---|
| **01 ESTABLISH** | New org onboarded | Identity resolution (legal name, EIN, jurisdiction, registry status), mission and theory-of-change draft, presence audit, brand baseline, org record created | Identity table complete; legal status sourced or explicitly flagged unknown |
| **02 PROVE** | Website/brand + proof system live | Site design gauntlet, proof inventory, first impact report, funder-facing one-pager, compliance posture baseline, donor/founder voice corpus built | Design score ≥ 9.0; every public claim has a source |
| **03 GROW** | Ready for audiences | Funder landscape research, prospect discovery, grant dossier drafts, content calendar in voice, newsletter drafts, event/outreach drafts | Nothing sent without approval; every artifact traceable to a primary source |
| **04 OPERATE** | Steady state | Routines (GTD), weekly briefing, monthly impact + finance pack, compliance calendar (filings, renewals, 990), inbox triage, support, retention/reporting | Recurring routines stable; ledger corrections trending down; no missed compliance dates |

Stage names are internal vocabulary but appear in the UI as a progress spine: **Establish → Prove → Grow → Operate**.

## Competitive position (what our copy should say)

Cofounder.co runs a business *around* your product. Cofounder.AI sells a six-specialist team
to founders and non-technical small businesses, but every action is a proposal you approve.
Instinct runs a personal agent that texts you and acts with one hard approval boundary
(purchases). Paperclip is an open-source org chart for your own agents. Polsia, NanoCorp,
SoGood, Durable, Lindy each cover slices.

**Our position:** the only one built for the *mission* side of the house — nonprofits and
small businesses — with trust, proof, and compliance as first-class features rather than
afterthoughts, and with the whole operating system installable in one command by someone who
does not write code.
