import { costUsd } from "./pricing.js"
import { extractJson } from "./schema.js"
import { type JsonSchema, type Reasoner, type ReasoningRequest, type ReasoningResult, ReasoningError, type ThinkingLevel } from "./types.js"

// Gemini 4 Neon via the Interactions API (REST, no SDK dependency).
//
// Endpoint and payload verified 2026-12-09 against
//   https://aistudio.google.com/docs/models/gemini-4-neon
//   https://aistudio.google.com/docs/interactions-overview
//   https://aistudio.google.com/docs/structured-output
//   https://aistudio.google.com/docs/thinking

export const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"
export const GEMINI_DEFAULT_MODEL = "gemini-4-neon"

export type GeminiOptions = {
  apiKey?: string
  model?: string
  thinkingLevel?: ThinkingLevel
  baseUrl?: string
  fetchImpl?: typeof fetch
}

type GeminiPayload = {
  model: string
  input: string
  system_instruction?: string
  generation_config?: Record<string, unknown>
  response_format?: { type: string; mime_type: string; schema: JsonSchema }
}

export function buildGeminiPayload(model: string, req: ReasoningRequest): GeminiPayload {
  const payload: GeminiPayload = { model, input: req.userPrompt }

  if (req.systemInstruction) payload.system_instruction = req.systemInstruction

  const generationConfig: Record<string, unknown> = {}
  if (req.thinkingLevel) generationConfig.thinking_level = req.thinkingLevel
  if (req.maxOutputTokens) generationConfig.max_output_tokens = req.maxOutputTokens
  if (Object.keys(generationConfig).length > 0) payload.generation_config = generationConfig

  if (req.jsonSchema) {
    payload.response_format = { type: "text", mime_type: "application/json", schema: req.jsonSchema }
  }

  return payload
}

export function createGeminiReasoner(opts: GeminiOptions = {}): Reasoner {
  const model = opts.model ?? GEMINI_DEFAULT_MODEL
  const thinkingLevel = opts.thinkingLevel ?? "high"
  const doFetch = opts.fetchImpl ?? fetch
  const baseUrl = opts.baseUrl ?? GEMINI_ENDPOINT

  return {
    provider: "gemini",
    model,
    thinkingLevel,
    async complete(req: ReasoningRequest): Promise<ReasoningResult> {
      const apiKey = opts.apiKey ?? process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY
      if (!apiKey) throw new ReasoningError("GEMINI_API_KEY not set.", "gemini")

      const payload = buildGeminiPayload(model, { ...req, thinkingLevel: req.thinkingLevel ?? thinkingLevel })

      const res = await doFetch(baseUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(payload),
        signal: req.signal,
      })

      const raw = await res.text()
      if (!res.ok) throw new ReasoningError(`Gemini request failed (${res.status}).`, "gemini", res.status, raw.slice(0, 800))

      let body: {
        interaction?: {
          output_text?: string
          status?: string
          usage?: { total_input_tokens?: number; total_output_tokens?: number; total_thought_tokens?: number }
        }
      }
      try {
        body = JSON.parse(raw) as typeof body
      } catch {
        throw new ReasoningError("Gemini returned a non-JSON response.", "gemini", res.status, raw.slice(0, 400))
      }

      const interaction = body.interaction
      if (!interaction) throw new ReasoningError("Gemini response had no interaction payload.", "gemini", res.status, raw.slice(0, 400))
      if (interaction.status && interaction.status !== "completed") {
        throw new ReasoningError(`Gemini interaction status is "${interaction.status}".`, "gemini", res.status, raw.slice(0, 400))
      }

      const text = interaction.output_text ?? ""
      const usage = interaction.usage ?? {}
      const inputTokens = usage.total_input_tokens ?? 0
      const outputTokens = usage.total_output_tokens ?? 0
      const thoughtTokens = usage.total_thought_tokens ?? 0

      let json: unknown
      if (req.jsonSchema) {
        try {
          json = extractJson(text)
        } catch (e) {
          throw new ReasoningError(`Model output was not valid JSON: ${(e as Error).message}`, "gemini", res.status, text.slice(0, 400))
        }
      }

      return {
        provider: "gemini",
        model,
        thinkingLevel: req.thinkingLevel ?? thinkingLevel,
        text,
        json,
        usage: {
          inputTokens,
          outputTokens,
          thoughtTokens,
          costUsd: costUsd(model, inputTokens, outputTokens + thoughtTokens),
        },
      }
    },
  }
}
