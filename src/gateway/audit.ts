import crypto from "node:crypto"

import { canonicalJson } from "./hash.js"

// Append-only, hash-chained audit log. Each entry carries the hash of the previous entry, so a
// deleted or edited line breaks the chain and is detectable. This is the record of who approved
// what, when, and at what cost.

export type AuditEvent = {
  seq: number
  ts: string
  type: string
  actor: string
  actionId?: string
  actionHash?: string
  detail: Record<string, unknown>
  prevHash: string
  hash: string
}

export const GENESIS_HASH = "0".repeat(64)

function eventHash(e: Omit<AuditEvent, "hash">): string {
  return crypto.createHash("sha256").update(canonicalJson(e)).digest("hex")
}

export function appendEvent(log: AuditEvent[], event: Omit<AuditEvent, "seq" | "prevHash" | "hash">): AuditEvent[] {
  const last = log[log.length - 1]
  const prevHash = last ? last.hash : GENESIS_HASH
  const base = { ...event, seq: log.length + 1, prevHash }
  return [...log, { ...base, hash: eventHash(base) }]
}

export function verifyChain(log: AuditEvent[]): { ok: boolean; brokenAt?: number } {
  let prevHash = GENESIS_HASH
  for (const e of log) {
    if (e.seq !== 0 && e.prevHash !== prevHash) return { ok: false, brokenAt: e.seq }
    const { hash, ...rest } = e
    if (eventHash(rest) !== hash) return { ok: false, brokenAt: e.seq }
    prevHash = hash
  }
  return { ok: true }
}
