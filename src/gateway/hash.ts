import crypto from "node:crypto"

import type { Action } from "./types.js"

/** Canonical JSON: object keys sorted recursively, so the hash depends on content, not key order. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null"
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))

  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`
}

/**
 * Content hash of an action. The approval is bound to this hash, so if the agent rewrites the
 * action after a human approved it, the hash changes and the approval no longer applies.
 */
export function actionHash(action: Action): string {
  return crypto.createHash("sha256").update(canonicalJson(action)).digest("hex")
}

export function shortId(prefix = "act"): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`
}
