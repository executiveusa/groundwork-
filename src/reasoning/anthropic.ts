import Anthropic from "@anthropic-ai/sdk"
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod"

import { costUsd } from "./pricing.js"
import { extractJson } from "./schema.js"
import { type Reasoner, type ReasoningRequest, type ReasoningResult, ReasoningError, type ThinkingLevel } from "./types.js"

// Anthropic path, preserved from the original src/analyze.ts so the audit keeps working when no
// Gemini key is configured. Structured output uses the SDK's zod helper when a zod schema is
// supplied, and falls back to prompt + client-side parsing otherwise.

export const ANTHROPIC_DEFAULT_MODEL = "claude-opus-5-5"

export type AnthropicOptions = {
  apiKey?: string
  model?: string
  thinkingLevel?: ThinkingLevel
}

export function createAnthropicReasoner(opts: AnthropicOptions = {}): Reasoner {
  const model = opts.model ?? process.env.AUDIT_MODEL ?? ANTHROPIC_DEFAULT_MODEL
  const thinkingLevel = opts.thinkingLevel ?? "high"

  return {
    provider: "anthropic",
    model,
    thinkingLevel,
    async complete(req: ReasoningRequest): Promise<ReasoningResult> {
      const apiKey = opts.apiKey ?? process.env.ANTHROPIC_API_KEY
      if (!apiKey) throw new ReasoningError("ANTHROPIC_API_KEY not set.", "anthropic")

      const client = new Anthropic({ apiKey })
      const effort = req.thinkingLevel === "xhigh" ? "high" : req.thinkingLevel ?? "high"

      const params: Record<string, unknown> = {
        model,
        max_tokens: req.maxOutputTokens ?? 32000,
        system: req.systemInstruction,
        messages: [{ role: "user", content: req.userPrompt }],
      }

      if (req.zodSchema) {
        params.output_config = { effort, format: zodOutputFormat(req.zodSchema as never) }
      }

      const stream = client.messages.stream(params as never)
      const msg = await stream.finalMessage()
      const block = msg.content.find((b) => b.type === "text")
      if (!block || block.type !== "text") throw new ReasoningError(`No text in response (stop_reason=${msg.stop_reason})`, "anthropic")
      if (msg.stop_reason === "max_tokens") throw new ReasoningError("Model output was cut off; rerun or reduce the crawl size.", "anthropic")

      const text = block.text
      const inputTokens = msg.usage.input_tokens ?? 0
      const outputTokens = msg.usage.output_tokens ?? 0

      let json: unknown
      if (req.jsonSchema || req.zodSchema) {
        try {
          json = extractJson(text)
        } catch (e) {
          throw new ReasoningError(`Model output was not valid JSON: ${(e as Error).message}`, "anthropic", undefined, text.slice(0, 400))
        }
      }

      return {
        provider: "anthropic",
        model,
        thinkingLevel: req.thinkingLevel ?? thinkingLevel,
        text,
        json,
        usage: { inputTokens, outputTokens, thoughtTokens: 0, costUsd: costUsd(model, inputTokens, outputTokens) },
      }
    },
  }
}
