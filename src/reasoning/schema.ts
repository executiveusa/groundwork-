import { z } from "zod/v4"

import type { JsonSchema } from "./types.js"

// Gemini supports a subset of JSON Schema. Unsupported or noisy keywords are stripped so the
// schema is accepted rather than rejected with 400 INVALID_ARGUMENT.
//
// Supported by Gemini (kept): type (incl. ["string","null"]), properties, required,
// additionalProperties, items, enum, description, title, minimum, maximum, minItems, maxItems,
// format (date, date-time, time).
// Ignored or unsupported by Gemini (dropped): $schema, $ref/$defs, default, examples,
// minLength/maxLength, minProperties/maxProperties, uniqueItems, contains, pattern,
// propertyNames, and formats outside date/date-time/time.
//
// Verified 2026-12-09: https://aistudio.google.com/docs/structured-output

const DROP = new Set([
  "$schema",
  "$id",
  "$ref",
  "$defs",
  "definitions",
  "default",
  "examples",
  "readOnly",
  "writeOnly",
  "deprecated",
  "contentEncoding",
  "contentMediaType",
  "minLength",
  "maxLength",
  "minProperties",
  "maxProperties",
  "uniqueItems",
  "contains",
  "minContains",
  "maxContains",
  "propertyNames",
  "pattern",
])

const ALLOWED_FORMATS = new Set(["date", "date-time", "time"])

export function zodToJsonSchema(schema: unknown): JsonSchema | undefined {
  const toJson = (z as unknown as { toJSONSchema?: (s: unknown, o?: unknown) => JsonSchema }).toJSONSchema
  if (typeof toJson !== "function") return undefined

  try {
    const raw = toJson(schema, { io: "input" }) as JsonSchema
    return sanitizeForGemini(raw)
  } catch {
    return undefined
  }
}

export function sanitizeForGemini(schema: JsonSchema): JsonSchema {
  const out: JsonSchema = {}

  for (const [key, value] of Object.entries(schema)) {
    if (DROP.has(key)) continue

    if (key === "anyOf" && Array.isArray(value)) {
      // Collapse nullable unions: {anyOf:[{type:"number"},{type:"null"}]} -> {type:["number","null"]}
      const parts = value as JsonSchema[]
      const nullPart = parts.find((p) => p.type === "null")
      const rest = parts.filter((p) => p.type !== "null")
      if (nullPart && rest.length === 1) {
        const inner = rest[0] as JsonSchema
        const innerType = inner.type
        if (typeof innerType === "string") {
          out.type = [innerType, "null"]
          for (const [k, v] of Object.entries(inner)) if (k !== "type") out[k] = sanitizeForGemini(v as JsonSchema)
          continue
        }
      }
      out.anyOf = parts.map((p) => sanitizeForGemini(p))
      continue
    }

    if (key === "type" && Array.isArray(value)) {
      const types = (value as string[]).filter((t) => t !== "null")
      out.type = value.includes("null") ? [...types, "null"] : types
      continue
    }

    if (key === "format" && typeof value === "string" && !ALLOWED_FORMATS.has(value)) continue

    if (key === "properties" && value && typeof value === "object") {
      const props: Record<string, JsonSchema> = {}
      for (const [name, sub] of Object.entries(value as Record<string, unknown>)) {
        props[name] = sanitizeForGemini(sub as JsonSchema)
      }
      out.properties = props
      continue
    }

    if (key === "items" && value && typeof value === "object") {
      out.items = sanitizeForGemini(value as JsonSchema)
      continue
    }

    if (key === "additionalProperties" && value && typeof value === "object") {
      out.additionalProperties = sanitizeForGemini(value as JsonSchema)
      continue
    }

    out[key] = value
  }

  return out
}

/** Extract a JSON document from a model response that may be wrapped in markdown fences. */
export function extractJson(text: string): unknown {
  const trimmed = text.trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(trimmed)
  const body = fenced?.[1]?.trim() ?? trimmed

  try {
    return JSON.parse(body)
  } catch {
    // Fall back to the outermost JSON object/array in the text.
    const start = body.search(/[[{]/)
    if (start < 0) throw new Error("No JSON document found in model output")
    const last = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"))
    if (last <= start) throw new Error("No JSON document found in model output")
    return JSON.parse(body.slice(start, last + 1))
  }
}
