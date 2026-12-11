# 07 — Open Questions for the Owner

These are decisions only the owner can make. The builder should **proceed on the stated defaults
until told otherwise**, and record each assumption in `DECISIONS.md`. Answers to Q1 and Q2 change
the build's shape materially, so get them early.

---

### Q1 — What is the first paid product?

**Default assumption:** a self-hosted, per-organization install (one org = one install = one
Hermes instance) with a hosted tier later.

Alternatives: (a) single multi-tenant SaaS from day one; (b) self-hosted only, never hosted;
(c) hosted-only, no install at all.

*Why it matters:* multi-tenancy changes isolation, billing, and compliance work substantially
and conflicts with the "one-click, non-technical" promise in v1.

### Q2 — Where does the 24/7 runtime actually live?

**Default assumption:** the customer's own VPS (or Hermes Cloud), installed by one command.

Alternatives: (a) we operate the servers and the customer just clicks a link; (b) Hermes Cloud
per org; (c) the owner's server fans out to many org workspaces.

*Why it matters:* (a) makes us an operator with liability; (c) is the strongest "super simple"
story but makes every org's data pass through our machine — a policy decision, not a technical one.

### Q3 — How is it priced, and is it subsidized for nonprofits?

**Default assumption:** per-organization subscription with usage metering (mirroring cofounder.co's
$40–$120 shape), with a free or reduced tier for nonprofits funded by a partner or grant.

*Needed:* the meter must exist either way, because a 24/7 agent on a metered model is an unbounded
bill without one.

### Q4 — Which approval model for outbound?

**Default assumption:** every external send (email, post, form submission, application filing)
requires explicit approval, with no batching and no auto-approve. Internal research, drafting, and
scraping run unattended.

Alternatives: (a) allow per-org auto-approve for low-risk classes (e.g. calendar invites);
(b) time-boxed delegation ("approve anything under $50 this week").

*Why it matters:* this is the trust boundary. Instinct's documented failures were exactly here.

### Q5 — Which financial institutions and payment providers must work in v1?

**Default assumption:** Stripe for donations, plus Plaid for bank reads if the org uses it.

*Needed:* nonprofits frequently cannot use merchant acquirers for restricted purposes, and some
use fiscal sponsors with their own payment rails.

### Q6 — Is there a legal-entity formation step, and who signs?

**Default assumption:** no. The system prepares checklists and drafts for 501(c)(3) applications,
state registrations, and fiscal-sponsor agreements, and escalates to a lawyer or the fiscal
sponsor. It never submits legal filings in v1.

*Why it matters:* filing on a nonprofit's behalf is a liability-heavy, jurisdiction-specific
problem; it also overlaps with the audit method's public-record work.

### Q7 — Which pilot organizations?

**Default assumption:** three real orgs — one small nonprofit, one fiscal-sponsor project, one
small service business — with a named contact on each side who can approve within hours.

*Why it matters:* the acceptance criteria require real-world verification, and the voice engine
cannot be calibrated without a real client's verbatim writing.

### Q8 — Do we build on the `morluto/rea` and `replica-skill` repos, or study them?

**Default assumption:** study both as method references (both MIT), vendor neither wholesale, and
implement the "reverse-engineer a feature" capability inside our own repo so it stays ours.

### Q9 — Should the founder-ghostwriter method be a general engine or stay founder-focused?

**Default assumption:** keep the method as the engine, but make the *clients* broader — a
nonprofit's "voice" may be the ED, the board chair, or the program's communications lead, and
sometimes the org voice is deliberately plural. Add a multi-voice mode only if pilots demand it.

### Q10 — Data residency and training posture

**Default assumption:** all org data stays in the org's workspace and our own infrastructure; no
org content is used for training; third-party model calls carry only the minimum context needed
for the step, and redaction runs before every outbound prompt where PII is present.

*Needed:* many nonprofits have funder-imposed data clauses. This also affects which model
providers can be used at all for a given org.

---

## Assumptions already baked into the specification (flag any you disagree with)

| # | Assumption | Where it shows up |
|---|---|---|
| A1 | `executiveusa/groundwork` is private or not yet created; the owner must confirm access | README repo table |
| A2 | Gemini 4 Neon is the builder model, `high` default, `xhigh` for decisions | 06 §A |
| A3 | Hermes Agent (MIT, Nous) is the runtime, self-hosted | 03 §B |
| A4 | Composio/Rube is the integration layer; Firecrawl is the research layer | 03 §C |
| A5 | The ChatGPT plugin is the 2026 format (skills + remote MCP + optional Apps SDK widget), because consumer Custom GPTs retire 2026-12-11 | 03 §D |
| A6 | v1 ships one complete pipeline ("Prove It"), not all four stages | 05 §G |
| A7 | No legal filing, no incorporation, no ad management in v1 | 01 §Non-goals |
| A8 | Single-org isolation (no multi-tenant v1) | 01 §Non-goals, 03 §G |
| A9 | ICM is the workspace layer; framework code is allowed only where ICM's documented limits
apply (the concurrent 24/7 loop, approval gateway, real-time messaging) | 03 §A, 05 §C |
| A10 | HumanLayer MIT attribution retained wherever their skills are ported | 04 §2, §8 |
