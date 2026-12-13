# Founder intelligence v1 — local private workflow

## Boundary and decision

Extend the platform branch (Groundwork PR #3, baseline 61fd91b18e91c41627e3240bb0e6216b427f4874). Keep the existing 107-item audit, provider-neutral reasoning, ICM workspace, approval gateway, and CLI. No new provider dependency, API credential, public endpoint, automatic model spend, or publishing capability in this slice. The source methods are the supplied founder-ghostwriter setup/reference, the supplied Marketing Against the Grain founder-content interview, and Matt Pocock's Grill Me approach. Only an original implementation of the methods is included.

## Private inputs

Use a single operator and trusted local filesystem for now. The existing AUDIT_CLIENTS_DIR setting selects the root; by default this is the git-ignored clients directory. Within the authorized client:

- workspace/00_establish/output/founder-intelligence/<run>/intake.json
- workspace/00_establish/output/founder-intelligence/<run>/plan-input.json
- workspace/02_grow/output/founder-intelligence/<run>/ (generated plan, briefs, drafts, reviews, delivery)

Slug and run must be lowercase hyphen-separated identifiers. Do not put client data in Git or public fixtures. Initialize the normal workspace when a real URL exists. The founder intake can begin before a website exists.

The intake schema is exported in src/founder/intelligence.ts. Required top-level fields: slug, organization, mode (business/nonprofit), locale (en/es), consent (by, at, aiProcessing:true, transcriptUse:true), sources, answers; optional unresolved and bannedPhrases arrays. Sources carry id, kind, locator, capturedAt, text, authorized:true, draftUse. Answers carry id, field, sourceId, exact excerpt, status (reported/verified_fact/approved_opinion/internal), draftUse, reviewedBy and reviewedAt as applicable. All dates are ISO timestamps. Draft permission requires a named human reviewer and source permission. Interview testimony cannot become verified_fact solely because it was transcribed. Source matching and digests establish provenance, not semantic truth; verification and permissions require human review. Flag all unresolved conflicts instead of silently choosing a version.

plan-input.json contains four weekly questions and three ordered topic entries (learn, see, experience), each with id, role, topic and allowed anchorIds. Use distinct evidence and actual audience questions. The prepared topic plan includes socialDropsInput, conforming to the existing Social Drops strategy contract (clientId, campaignId, objective, questions, posts). The first week is the tested slice; remaining weeks are not approved creative output.

## Commands

    node bin/audit.mjs founder prepare <slug> <run>
    node bin/audit.mjs approve <slug> <approvalId> --by <authorized-owner>
    node bin/audit.mjs founder briefs <slug> <run> <approvalId>
    node bin/audit.mjs founder review <slug> <run> <approvalId>
    node bin/audit.mjs founder finalize <slug> <run> <approvalId>

Prepare generates context and missing questions, then uses the existing gateway to propose exact context + plan for private drafting. Read the private approval card. Denied/dismissed plans are not silently re-proposed. Briefs validate the existing approval against the current exact content. Dispatch the briefs via separately authorized agent sessions. The CLI does not invoke a model, send a message or publish.

For review, place drafts.json in the grow output directory: array of three objects with postId, taskDigest, writerId, text, claims[{assertion,anchorId}]. Every factual assertion must be accounted for, even if an automated check cannot identify omitted claims. Review writes cold-review.json and fact-review.json. Send them to different clean reviewer contexts. Reviewers must record every post, verdict and issue.

For finalize, place reviews.json in the same directory: two objects with kind (fact/cold), reviewerId, draftSetDigest, judgments[{postId,verdict (pass/revise),issues[]}]. Both must pass on the exact draft set. A changed source, plan, draft or review cannot inherit an old approval or review. delivery.json remains ready_for_human_review, publishAuthorized:false. Writer/reviewer IDs are attestations; a real agent execution receipt and independently verified output are required before calling the review independent in production.

## Live voice — next gated transport

Official OpenAI Agents SDK voice quickstart:
https://openai.github.io/openai-agents-js/guides/voice-agents/quickstart/
Realtime authentication:
https://developers.openai.com/api/docs/guides/realtime
https://developers.openai.com/api/reference/resources/realtime/subresources/client_secrets/methods/create

Verified official documentation on 2026-12-13: use RealtimeAgent + RealtimeSession, browser WebRTC, server-minted short-lived client secrets, and history events. The documented quickstart model is gpt-realtime-2.1; reverify availability/pricing at integration. SDK package registry metadata observed @openai/agents-realtime 0.23.2 with Zod 4 peer requirement; do not upgrade the audit stack blindly. Pin and test the dependency in the bounded voice slice.

The voice session is an intake transport, not another agent platform. No long-lived key in the browser, no public token minting route, no raw audio retention by default. Authenticated tenant + run binding, explicit disclosed microphone/transcription/AI-processing consent, one-time session authorization, server-enforced session and spend limits, rate limiting, stop control, revocation, and private storage are mandatory. Browser-provided transcripts and tool payloads are untrusted. Confirm actual transcript excerpts and authorizations with the founder; save only structured, source-linked material. Allow typed answers and authorized existing transcripts instead of an AI call. No live model calls or real founder interview have been performed in this slice.

## Acceptance and known gaps

The initial local tests exercise consent, tenant ID, verbatim provenance, permissions, conflicting facts, conditional questions, exact plan approval, separate briefs, Social Drops strategy input, stale/invalid drafts, self-review, changed review digest and private delivery of three fixture posts. This is not a proof of live voice, automated agent independence, a real founder interview, grant eligibility, multi-tenant production isolation, or final campaign publishing. The existing gateway is a local single-operator gate, not a complete authentication/security boundary; use an independently reviewed server gateway before connecting live clients or paid model operations.

Rollback: revert this feature branch/commit before merging; no existing audit data, payment records, scheduling, or client state were migrated. Client run folders are private; never delete or overwrite them without authorization.
