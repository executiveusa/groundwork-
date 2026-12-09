import { describe, expect, it } from "vitest"
import { z } from "zod/v4"

import { buildGeminiPayload, createGeminiReasoner, extractJson, getReasoner, sanitizeForGemini, zodToJsonSchema } from "../src/reasoning/index.js"
import { costUsd } from "../src/reasoning/pricing.js"
import type { JsonSchema } from "../src/reasoning/types.js"

const props = (schema: JsonSchema | undefined): Record<string, JsonSchema> => (schema?.properties ?? {}) as Record<string, JsonSchema>

describe("gemini payload", () => {
  it("sends model, input, system instruction and thinking level", () => {
    const payload = buildGeminiPayload("gemini-4-neon", {
      systemInstruction: "SYSTEM",
      userPrompt: "USER",
      thinkingLevel: "xhigh",
      maxOutputTokens: 32000,
      jsonSchema: { type: "object", properties: { a: { type: "string" } } },
    })

    expect(payload.model).toBe("gemini-4-neon")
    expect(payload.input).toBe("USER")
    expect(payload.system_instruction).toBe("SYSTEM")
    expect(payload.generation_config?.thinking_level).toBe("xhigh")
    expect(payload.generation_config?.max_output_tokens).toBe(32000)
    expect(payload.response_format?.mime_type).toBe("application/json")
  })
})

describe("schema sanitizing", () => {
  it("drops keywords Gemini does not enforce", () => {
    const out = sanitizeForGemini({
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "object",
      properties: { name: { type: "string", minLength: 2, default: "x", pattern: "^a" } },
      required: ["name"],
    })

    expect(out).not.toHaveProperty("$schema")
    expect(props(out).name).not.toHaveProperty("minLength")
    expect(props(out).name).not.toHaveProperty("default")
    expect(props(out).name).not.toHaveProperty("pattern")
    expect(props(out).name?.type).toBe("string")
    expect(out.required).toEqual(["name"])
  })

  it("rewrites nullable unions as a type array", () => {
    const out = sanitizeForGemini({ type: "object", properties: { grade: { anyOf: [{ type: "number", minimum: 0 }, { type: "null" }] } } })
    expect(props(out).grade?.type).toEqual(["number", "null"])
  })

  it("converts a zod schema without $schema or unsupported keywords", () => {
    const schema = zodToJsonSchema(z.object({ name: z.string().min(2).default("x"), grade: z.number().min(0).max(10).nullable() }))
    expect(schema).toBeDefined()
    expect(schema).not.toHaveProperty("$schema")
    expect(props(schema).grade?.type).toEqual(["number", "null"])
  })
})

describe("json extraction", () => {
  it("parses fenced json", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 })
  })

  it("parses bare json", () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 })
  })
})

describe("gemini reasoner", () => {
  it("returns parsed json, usage and cost", async () => {
    const calls: string[] = []
    const fakeFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      calls.push(String(init?.body))
      return new Response(
        JSON.stringify({
          interaction: {
            output_text: '{"grades":{},"findings":[],"whatAFunderSees":"x"}',
            status: "completed",
            usage: { total_input_tokens: 1000, total_output_tokens: 500, total_thought_tokens: 250 },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )
    }) as unknown as typeof fetch

    const reasoner = createGeminiReasoner({ apiKey: "test-key", fetchImpl: fakeFetch })
    const result = await reasoner.complete({
      systemInstruction: "SYSTEM",
      userPrompt: "USER",
      jsonSchema: { type: "object" },
    })

    expect(result.json).toEqual({ grades: {}, findings: [], whatAFunderSees: "x" })
    expect(result.usage.inputTokens).toBe(1000)
    expect(result.usage.thoughtTokens).toBe(250)
    // $3/1M input + $15/1M output (output price includes thinking tokens).
    expect(result.usage.costUsd).toBeCloseTo(1000 / 1e6 * 3 + 750 / 1e6 * 15, 10)
    expect(calls[0]).toContain("gemini-4-neon")
  })

  it("surfaces provider errors instead of guessing", async () => {
    const failingFetch = (async () => new Response("nope", { status: 400 })) as unknown as typeof fetch
    const reasoner = createGeminiReasoner({ apiKey: "test-key", fetchImpl: failingFetch })

    await expect(reasoner.complete({ systemInstruction: "s", userPrompt: "u" })).rejects.toThrow(/failed \(400\)/)
  })
})

describe("provider selection", () => {
  it("defaults to gemini", () => {
    expect(getReasoner().provider).toBe("gemini")
  })

  it("rejects an unknown provider", () => {
    expect(() => getReasoner({ provider: "gpt" })).toThrow(/Unknown reasoning provider/)
  })

  it("selects anthropic when asked", () => {
    expect(getReasoner({ provider: "anthropic" }).provider).toBe("anthropic")
  })
})
