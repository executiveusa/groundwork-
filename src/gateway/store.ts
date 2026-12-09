import fs from "node:fs"
import path from "node:path"

import { clientDir } from "../paths.js"
import { type AuditEvent, appendEvent } from "./audit.js"
import { type BudgetState, emptyBudgetState } from "./budget.js"
import { type Approval, type Receipt, approvalSchema } from "./types.js"

// Gateway state lives beside the client data it protects, under clients/<slug>/gateway/.
// clients/ is git-ignored, so approvals, receipts and audit logs never reach the repo.

export const gatewayDir = (slug: string) => path.join(clientDir(slug), "gateway")

const ensureDir = (slug: string) => {
  const dir = gatewayDir(slug)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

export function loadApprovals(slug: string): Approval[] {
  const file = path.join(gatewayDir(slug), "approvals.json")
  if (!fs.existsSync(file)) return []
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as unknown
  if (!Array.isArray(raw)) return []
  return raw.map((a) => approvalSchema.parse(a))
}

export function saveApprovals(slug: string, approvals: Approval[]): void {
  ensureDir(slug)
  fs.writeFileSync(path.join(gatewayDir(slug), "approvals.json"), JSON.stringify(approvals, null, 2))
}

export function loadAudit(slug: string): AuditEvent[] {
  const file = path.join(gatewayDir(slug), "audit.jsonl")
  if (!fs.existsSync(file)) return []
  return fs
    .readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as AuditEvent)
}

export function appendAudit(slug: string, event: Omit<AuditEvent, "seq" | "prevHash" | "hash">): AuditEvent[] {
  const log = appendEvent(loadAudit(slug), event)
  ensureDir(slug)
  fs.appendFileSync(path.join(gatewayDir(slug), "audit.jsonl"), `${JSON.stringify(log[log.length - 1])}\n`)
  return log
}

export function loadBudget(slug: string): BudgetState {
  const file = path.join(gatewayDir(slug), "budget.json")
  if (!fs.existsSync(file)) return emptyBudgetState()
  return JSON.parse(fs.readFileSync(file, "utf8")) as BudgetState
}

export function saveBudget(slug: string, state: BudgetState): void {
  ensureDir(slug)
  fs.writeFileSync(path.join(gatewayDir(slug), "budget.json"), JSON.stringify(state, null, 2))
}

export function saveReceipt(slug: string, receipt: Receipt): void {
  ensureDir(slug)
  fs.writeFileSync(path.join(gatewayDir(slug), `receipt-${receipt.id}.json`), JSON.stringify(receipt, null, 2))
}

export function loadReceipts(slug: string): Receipt[] {
  const dir = gatewayDir(slug)
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((f) => f.startsWith("receipt-") && f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as Receipt)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1))
}
