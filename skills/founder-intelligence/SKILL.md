---
name: founder-intelligence
description: Interview a founder, turn consented source material into reviewed context, prepare separate editorial drafts, and review source support and voice without publishing.
---

# Founder intelligence

Read docs/FOUNDER-INTELLIGENCE.md for the executable contract. Inspired by the Grill Me questioning method and the supplied founder-ghostwriter method; use the methods rather than copying their source files or another client's voice.

## Intake

Research already available public evidence first. Ask only the next missing or contradictory question, in the founder's chosen language. Ask for examples, concrete evidence, and distinct facts versus opinions. Accept existing authorized interviews, notes, meetings, posts and documents. Disclose AI processing and transcription before collection; do not record or retain audio by default. Obtain consent and exact permission to use any quotes, names, results, or media. No sensitive participant or donor records in prompts.

The question areas are origin, mission, audience, offer, differentiation, evidence, objective, destination, voice, constraints and authority. For nonprofits add legal identity, funding and impact. Capture verbatim examples of the founder's actual writing or speech, not a generic style description. Source every excerpt. Keep reported claims, human-reviewed facts, approved opinions and internal information distinct. Do not choose between conflicting answers silently.

## Run

1. Prepare intake.json and plan-input.json in the private run directory defined in the contract. Run founder prepare. Resolve missing/conflicting answers; a context digest is not independent factual verification.
2. Have the authorized owner review the exact context and topic plan using the existing gateway. A different plan or context invalidates approval.
3. Run founder briefs. Dispatch each of the three first-week briefs into its own clean agent context. Do not combine them into a single drafting prompt. Use the existing reasoning/orchestration layer with a separately approved budget. Do not call a provider automatically from the CLI.
4. Store each draft with its exact task digest, writer ID and claims mapped to allowed anchors. Run founder review.
5. Send only the cold packet to a fresh editorial reviewer; independently send the fact packet to a separate fact checker. Verify attribution, timing, rights, all factual assertions, voice, first-reader clarity and repetitive structure. Neither writer reviews their own work.
6. Run founder finalize with exact review receipts. Revise blocked posts, then repeat both reviews. This produces private review-ready material, not permission to publish.
7. Feed the approved strategy to the existing Social Drops strategy interface. The next production slice expands the same workflow to 12 primary posts and media/print exports.
8. Log founder corrections as before, after, type, generalized rule, status and where enforced in the existing client ledger. Do not silently transfer preferences across tenants.

A fixture passing the workflow proves deterministic controls, not independent model execution or a live interview. The voice integration is a separately gated transport using the same intake contract.
