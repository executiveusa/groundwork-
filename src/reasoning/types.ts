// Provider-agnostic reasoning layer.
//
// One interface, several providers. The default is Gemini 4 Neon (1M context, thinking levels
// low|medium|high|xhigh, $3.00/1M input and $15.00/1M output). The Anthropic path is preserved
// so the audit keeps working if a Gemini key is not available.
//
// Facts verified against the live docs on 2026-12-09:
//   - model id `gemini-4-neon`, GA 2026-11-18
//   - REST endpoint POST https://generativelanguage.googleapis.com/v1beta/interactions
//   - auth header `x-goog-api-key`
//   - request: model, input, system_instruction, generation_config{thinking_level, max_output_tokens}
//   - structured output: response_format{type:"text", mime_type:"application/json", schema}
//   - response: interaction.output_text, interaction.usage{total_input_tokens,total_output_tokens,total_thought_tokens}

export const THINKING_LEVELS = ["low", "medium", "high", "xhigh"] as const
export type ThinkingLevel = (typeof THINKING_LEVELS)[number]

export type JsonSchema = Record<string, unknown>

export type ReasoningUsage = {
  inputTokens: number
  outputTokens: number
  thoughtTokens: number
  costUsd: number
}

export type ReasoningRequest = {
  systemInstruction: string
  userPrompt: string
  /** JSON Schema for structured output. Providers that cannot enforce it fall back to prompt + validation. */
  jsonSchema?: JsonSchema
  /** Zod schema, used by providers with first-class zod support (Anthropic). */
  zodSchema?: unknown
  thinkingLevel?: ThinkingLevel
  maxOutputTokens?: number
  signal?: AbortSignal
}

export type ReasoningResult = {
  provider: string
  model: string
  thinkingLevel: ThinkingLevel
  text: string
  /** Parsed JSON when the provider returned a JSON document; undefined otherwise. */
  json?: unknown
  usage: ReasoningUsage
}

export type Reasoner = {
  provider: string
  model: string
  thinkingLevel: ThinkingLevel
  complete(req: ReasoningRequest): Promise<ReasoningResult>
}

export class ReasoningError extends Error {
  constructor(
    message: string,
    readonly provider: string,
    readonly status?: number,
    readonly body?: string,
  ) {
    super(message)
    this.name = "ReasoningError"
  }
}
