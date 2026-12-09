# Architecture

Evidence layer (deterministic, no LLM): `crawl.ts` (same-origin, SSRF-guarded, max pages), `technical.ts` (title/description/h1/alt/viewport/canonical/JSON-LD/forms/legal links), `records.ts` (ProPublica Nonprofit Explorer), `search.ts` (query planner + optional Firecrawl), `presence.ts` (found / not_found / unknown, never accuses on weak evidence).

Reasoning layer: `analyze.ts` builds a prompt from profile + evidence + the applicable checklist (`appliesWhen` tags) and asks the reasoning layer for a `findings` JSON validated by zod (`schema.ts`). The reasoning layer is provider-agnostic (`reasoning/`): Gemini 4 Neon by default (`reasoning/gemini.ts`, REST, no SDK dependency), Anthropic preserved as a fallback (`reasoning/anthropic.ts`). Evidence classification and "needs human review" flags are mandatory.

Scoring: `scoring.ts` normalizes the 20 category weights from the Collins nonprofit audit. The source weights add up to **104**, not 100, so scores are `sum(weight*grade)/sum(weight of graded categories)`. Not-applicable categories (grade null) are excluded. Release gates: visual, UX, mobile and accessibility must be at least 8.5; evidence and funding readiness at least 9; any P0 blocks. Decision: SHIP / HOLD / REBUILD (<60) / INVESTIGATE (a category ungraded).

Report: `report.ts` renders HTML (print CSS), Markdown, CSV roadmap (30/60/90 days).

Not covered in code: browser-based visual checks (use the skills and chrome tooling), Lighthouse (run separately), live state registries (no uniform API, checked by hand). The live Claude API path has not been exercised without a key.

## Platform layers (added for the agent platform)

**`reasoning/` — provider-agnostic reasoning.** One interface, several providers. Gemini 4 Neon over the Interactions API (`POST /v1beta/interactions`, `x-goog-api-key`), request fields `model`, `input`, `system_instruction`, `generation_config{thinking_level, max_output_tokens}`, structured output via `response_format{type:"text", mime_type:"application/json", schema}`; response read from `interaction.output_text` and `interaction.usage`. zod schemas are converted with `z.toJSONSchema` and sanitized to the JSON Schema subset Gemini accepts (`reasoning/schema.ts`). Verified pricing lives in `reasoning/pricing.ts` ($3.00/1M input, $15.00/1M output for `gemini-4-neon`, thinking tokens billed as output). Provider selection is `REASONING_PROVIDER` / `REASONING_MODEL` / `REASONING_THINKING_LEVEL`.

**`workspace/` — ICM workspace.** Interpretable Context Methodology: numbered stage folders carry the sequence, `CONTEXT.md` per stage is the control point (inputs / process / outputs / human check), `_shared/` is the factory, `output/` is the product. `workspace/generate.ts` instantiates a workspace per organization by copying the template and the knowledge base into `_shared/kb/`; instances live in `clients/<slug>/workspace/` (git-ignored). `workspace/walk.ts` is the cold walk test: entry file small and routing, every stage contract complete, every declared input resolvable, one home per fact, entry + contract within the token budget.

**`gateway/` — approval, receipts, audit, budget.** Nothing that spends, sends, publishes, files or deletes runs without a human decision bound to the exact content of the action: `proposeAction` hashes the action (sha256 over canonical JSON), `decide` records approve / deny / dismiss, and `assertApproved` refuses an action whose hash no longer matches what was approved — a rewritten action needs a fresh approval. Receipts report what was read, sent, skipped and what it cost. The audit log is append-only and hash-chained, so an edited or deleted line is detectable. The budget meter charges every reasoning call and refuses when a ceiling is reached. State lives in `clients/<slug>/gateway/` (git-ignored).

CLI: `audit workspace <slug>` (create + walk test), `audit walk <slug>`, `audit propose|approve|deny|dismiss|approvals|receipt|audit|budget`.

