import { describe, expect, it } from "vitest"

import {
  ApprovalError,
  appendEvent,
  approvalCard,
  assertApproved,
  buildReceipt,
  decide,
  emptyBudgetState,
  BudgetError,
  budgetStatus,
  charge,
  proposeAction,
  verifyChain,
} from "../src/gateway/index.js"
import { actionSchema } from "../src/gateway/types.js"
import type { AuditEvent } from "../src/gateway/audit.js"

const email = actionSchema.parse({
  kind: "send_email",
  summary: "Send the January impact report to the foundation officer.",
  account: "gmail:me@example.org",
  recipients: ["officer@foundation.org"],
  body: "Dear Officer, here is the January impact report.",
  costUsd: 0,
  sideEffects: ["also copies board@example.org"],
})

describe("approval flow", () => {
  it("starts proposed and carries a content hash", () => {
    const a = proposeAction(email)
    expect(a.status).toBe("proposed")
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/)
  })

  it("hashes by content, not key order", () => {
    const a = proposeAction(email)
    const reordered = actionSchema.parse({ ...email })
    expect(proposeAction(reordered).hash).toBe(a.hash)
  })

  it("does not execute without approval", () => {
    const a = proposeAction(email)
    expect(() => assertApproved(a, email)).toThrow(ApprovalError)
  })

  it("executes an approved action when nothing changed", () => {
    const a = decide(proposeAction(email), "approve", { by: "owner" })
    expect(a.status).toBe("approved")
    expect(assertApproved(a, email).id).toBe(a.id)
  })

  it("invalidates the approval when the action is rewritten", () => {
    const a = decide(proposeAction(email), "approve", { by: "owner" })
    const rewritten = actionSchema.parse({ ...email, body: "Dear Officer, here is the February impact report." })
    expect(() => assertApproved(a, rewritten)).toThrow(/changed after approval/)
  })

  it("invalidates the approval when a recipient is added", () => {
    const a = decide(proposeAction(email), "approve", { by: "owner" })
    const wider = actionSchema.parse({ ...email, recipients: [...email.recipients, "press@example.com"] })
    expect(() => assertApproved(a, wider)).toThrow(ApprovalError)
  })

  it("records deny and dismiss as separate outcomes", () => {
    expect(decide(proposeAction(email), "deny").status).toBe("denied")
    expect(decide(proposeAction(email), "dismiss").status).toBe("dismissed")
  })

  it("refuses to decide twice", () => {
    const a = decide(proposeAction(email), "approve")
    expect(() => decide(a, "deny")).toThrow(/already approved/)
  })
})

describe("approval card", () => {
  it("shows the account, recipients, cost, side effects and exact content", () => {
    const card = approvalCard(proposeAction(email))
    expect(card).toContain("gmail:me@example.org")
    expect(card).toContain("officer@foundation.org")
    expect(card).toContain("Dear Officer, here is the January impact report.")
    expect(card).toContain("also copies board@example.org")
    expect(card).toContain("approve | deny | dismiss")
  })
})

describe("receipt", () => {
  it("reports what was read, sent, skipped and what it cost", () => {
    const a = decide(proposeAction({ ...email, costUsd: 2.5 }), "approve", { by: "owner" })
    const receipt = buildReceipt({ approval: a, read: ["profile.json"], sent: ["officer@foundation.org"], skipped: ["donor list"] })

    expect(receipt.read).toEqual(["profile.json"])
    expect(receipt.sent).toEqual(["officer@foundation.org"])
    expect(receipt.skipped).toEqual(["donor list"])
    expect(receipt.costUsd).toBe(2.5)
    expect(receipt.approvedBy).toBe("owner")
    expect(receipt.actionHash).toBe(a.hash)
  })
})

describe("budget meter", () => {
  it("charges under the ceiling", () => {
    const state = emptyBudgetState({ dailyUsd: 1, monthlyUsd: 10 })
    const next = charge(state, { costUsd: 0.5, tokens: 1000, label: "audit" })
    expect(budgetStatus(next).dayUsd).toBeCloseTo(0.5, 10)
  })

  it("refuses a charge that would pass the ceiling", () => {
    const state = emptyBudgetState({ dailyUsd: 1, monthlyUsd: 10 })
    expect(() => charge(state, { costUsd: 2, tokens: 10, label: "audit" })).toThrow(BudgetError)
  })

  it("counts tokens as well as money", () => {
    const state = emptyBudgetState({ dailyTokens: 100, dailyUsd: 100 })
    expect(() => charge(state, { costUsd: 0, tokens: 200, label: "audit" })).toThrow(/tokens/)
  })
})

describe("audit chain", () => {
  it("links every entry to the previous one", () => {
    let log = appendEvent([], { ts: "2026-12-09T00:00:00Z", type: "proposed", actor: "agent", detail: {} })
    log = appendEvent(log, { ts: "2026-12-09T00:01:00Z", type: "approved", actor: "owner", detail: {} })
    expect(verifyChain(log).ok).toBe(true)
    expect(log[1]?.prevHash).toBe(log[0]?.hash)
  })

  it("detects a tampered entry", () => {
    let log = appendEvent([], { ts: "2026-12-09T00:00:00Z", type: "proposed", actor: "agent", detail: {} })
    log = appendEvent(log, { ts: "2026-12-09T00:01:00Z", type: "approved", actor: "owner", detail: {} })
    const second = log[1] as AuditEvent
    log[1] = { ...second, actor: "someone else" }
    const check = verifyChain(log)
    expect(check.ok).toBe(false)
    expect(check.brokenAt).toBe(2)
  })
})
