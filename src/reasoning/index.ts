import { createAnthropicReasoner } from "./anthropic.js"
import { createGeminiReasoner } from "./gemini.js"
import { type Reasoner, type ThinkingLevel } from "./types.js"

export const PROVIDERS = ["gemini", "anthropic"] as const
export type Provider = (typeof PROVIDERS)[number]

export type ReasonerOptions = {
  provider?: Provider | string
  model?: string
  apiKey?: string
  thinkingLevel?: ThinkingLevel
}

/**
 * Build a reasoner from explicit options, falling back to the environment.
 *
 * REASONING_PROVIDER  gemini (default) | anthropic
 * REASONING_MODEL     e.g. gemini-4-neon
 * REASONING_THINKING  low | medium | high | xhigh   (default high)
 * GEMINI_API_KEY / ANTHROPIC_API_KEY
 */
export function getReasoner(opts: ReasonerOptions = {}): Reasoner {
  const provider = (opts.provider ?? process.env.REASONING_PROVIDER ?? "gemini").toLowerCase()
  const thinkingLevel = (opts.thinkingLevel ?? (process.env.REASONING_THINKING_LEVEL as ThinkingLevel) ?? "high") as ThinkingLevel

  if (provider === "anthropic") {
    return createAnthropicReasoner({ apiKey: opts.apiKey, model: opts.model, thinkingLevel })
  }

  if (provider === "gemini") {
    return createGeminiReasoner({ apiKey: opts.apiKey, model: opts.model, thinkingLevel })
  }

  throw new Error(`Unknown reasoning provider "${provider}". Use one of: ${PROVIDERS.join(", ")}.`)
}

export * from "./types.js"
export { createGeminiReasoner, buildGeminiPayload, GEMINI_DEFAULT_MODEL, GEMINI_ENDPOINT } from "./gemini.js"
export { createAnthropicReasoner, ANTHROPIC_DEFAULT_MODEL } from "./anthropic.js"
export { zodToJsonSchema, sanitizeForGemini, extractJson } from "./schema.js"
export { costUsd, pricingFor, MODEL_PRICING } from "./pricing.js"
