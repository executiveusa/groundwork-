// Verified model pricing, USD per 1M tokens.
//
// Gemini 4 Neon: input $3.00, output $15.00 (output price includes thinking tokens).
// Source: https://aistudio.google.com/docs/models/gemini-4-neon (checked 2026-12-09).
//
// Anthropic prices are not hardcoded here: they change per model and per provider, so set
// REASONING_INPUT_PER_MILLION / REASONING_OUTPUT_PER_MILLION to meter a fallback provider
// accurately instead of guessing. When they are unset, cost is reported as 0 and token counts
// are still exact — the budget meter then refuses to treat "0" as "free" (see budget.ts).

export type ModelPricing = { inputPerMillion: number; outputPerMillion: number }

export const MODEL_PRICING: Record<string, ModelPricing> = {
  "gemini-4-neon": { inputPerMillion: 3, outputPerMillion: 15 },
}

export const DEFAULT_PRICING: ModelPricing = { inputPerMillion: 0, outputPerMillion: 0 }

export function pricingFor(model: string): ModelPricing {
  const known = Object.prototype.hasOwnProperty.call(MODEL_PRICING, model) ? MODEL_PRICING[model] : undefined
  if (known) return known

  const envIn = Number(process.env.REASONING_INPUT_PER_MILLION ?? NaN)
  const envOut = Number(process.env.REASONING_OUTPUT_PER_MILLION ?? NaN)
  if (Number.isFinite(envIn) && Number.isFinite(envOut)) return { inputPerMillion: envIn, outputPerMillion: envOut }

  return DEFAULT_PRICING
}

export function costUsd(model: string, inputTokens: number, outputTokens: number): number {
  const p = pricingFor(model)
  return (inputTokens / 1_000_000) * p.inputPerMillion + (outputTokens / 1_000_000) * p.outputPerMillion
}
